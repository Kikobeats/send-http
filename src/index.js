'use strict'

const { PassThrough, pipeline } = require('node:stream')

let sniffer
const sniffContentType = res => {
  sniffer ??= require('@kikobeats/set-content-type')
  return sniffer(res)
}

const noop = () => {}

const isStream = input => typeof input?.pipe === 'function'

/** Mirrors the guard `@kikobeats/set-content-type` applies to itself: the two
 * have to agree on when the type is still open, or the sniffer gets asked for
 * something it will refuse to do. */
const canSetContentType = res =>
  !res.headersSent && !res.hasHeader('content-type')

const setContentType = (res, type) => {
  if (canSetContentType(res)) res.setHeader('content-type', type)
}

const canAnswer = res => !res.headersSent && !res.writableEnded

/** Registered on the stream rather than through `pipeline`, which by its
 * callback has already destroyed the response. */
const forwardErrors = (stream, res, onError) => {
  let reported = false
  const report = error => {
    if (reported) return
    reported = true
    onError?.(error, res)
    if (canAnswer(res)) res.destroy()
  }
  stream.once('error', report)
  return report
}

const pipeStream = (res, statusCode, stream, report) => {
  // piping into a gone response throws; the stream still has to go somewhere.
  if (res.closed || res.writableEnded) {
    stream.destroy()
    return res
  }

  res.statusCode = statusCode
  if (canSetContentType(res)) {
    // `pipeline` never starts if this throws, so the source has to be
    // destroyed here. A deferred proxy would otherwise throw from the
    // upstream `'response'` listener.
    let destination
    try {
      destination = sniffContentType(res)
    } catch (error) {
      // `destroy` on an already-destroyed stream does not emit `error`.
      if (stream.destroyed) report(error)
      else stream.destroy(error)
      return res
    }
    pipeline(stream, destination, noop)
  } else {
    // the sniffer would hand back this same hop, wrapped in a second pipeline:
    // ~13% on a 64KB body. Never `stream` straight into `res` though, since
    // piping a request stream into a `ServerResponse` copies its headers over.
    pipeline(stream, new PassThrough(), res, noop)
  }
  return res
}

const sendStream = (res, statusCode, stream, { onError } = {}) => {
  const report = forwardErrors(stream, res, onError)
  return pipeStream(res, statusCode, stream, report)
}

/** Only what describes the body crosses; everything else is a fact about the
 * upstream, not the payload, and stops here. */
const STREAM_ALLOWED_HEADERS = [
  'accept-ranges',
  'content-disposition',
  'content-encoding',
  'content-range',
  'content-type'
]

/** Decoding hands over a different representation, so what described or
 * identified the old one is void: the encoding it named, the length and range
 * or digested over it, and the entity-tag that stood for it. Not limited to the
 * default allowlist, since a custom one can name any of them. */
const INVALIDATED_BY_DECODING = [
  'content-digest',
  'content-encoding',
  'content-length',
  'content-md5',
  'content-range',
  'digest',
  'etag',
  'repr-digest'
]

/** got < 14.6 decodes these and keeps the header; newer ones delete what they
 * decode. */
const DECODED_KEEPING_THE_HEADER = ['gzip', 'deflate', 'br']

/** What got decodes today. On a response without a body it decodes nothing and
 * keeps the header, which has to be answered as the `GET` would be. */
const DECODABLE = ['gzip', 'x-gzip', 'deflate', 'br', 'zstd']

const BODYLESS_STATUS_CODES = [204, 205, 304]

const isBodyless = ({ statusCode, request }) =>
  BODYLESS_STATUS_CODES.includes(statusCode) ||
  request?.options?.method === 'HEAD'

const isDecodable = encoding => {
  const codings = encoding
    .split(',')
    .map(coding => coding.trim())
    .filter(coding => coding !== '' && coding !== 'identity')
  return (
    codings.length > 0 && codings.every(coding => DECODABLE.includes(coding))
  )
}

const isStillEncoded = response => {
  const encoding = response.headers['content-encoding']?.toLowerCase()
  if (encoding === undefined) return false
  if (response.request?.options?.decompress === false) return true
  return isBodyless(response)
    ? !isDecodable(encoding)
    : !DECODED_KEEPING_THE_HEADER.includes(encoding)
}

/** A response out of got's cache has no `rawHeaders`, only its policy. */
const wasSentEncoded = ({ headers, rawHeaders = [], cachePolicy }) =>
  headers['content-encoding'] !== undefined ||
  cachePolicy?.responseHeaders()['content-encoding'] !== undefined ||
  rawHeaders.some(
    (name, index) =>
      index % 2 === 0 && name.toLowerCase() === 'content-encoding'
  )

/** `http.get` hands a response; got-style streams emit one later. */
const onceResponse = (upstream, onResponse) =>
  typeof upstream.statusCode === 'number' && upstream.headers != null
    ? onResponse(upstream)
    : upstream.once('response', onResponse)

const proxy = (
  res,
  upstream,
  { headers = STREAM_ALLOWED_HEADERS, decoded, onError } = {}
) => {
  // piping only guards from the moment it starts, which is a response away.
  if (res.closed) upstream.destroy()
  else res.once('close', () => upstream.destroy())

  const report = forwardErrors(upstream, res, onError)

  onceResponse(upstream, upstreamRes => {
    if (!canAnswer(res)) return upstream.destroy()

    // headers that arrived on the body being piped describe it; headers off a
    // separate object describe the hop before whatever that object did, and got
    // decodes there by default.
    const isDecoded =
      decoded ?? (upstreamRes !== upstream && !isStillEncoded(upstreamRes))
    const dropEncoded = isDecoded && wasSentEncoded(upstreamRes)

    for (const header of headers) {
      if (dropEncoded && INVALIDATED_BY_DECODING.includes(header)) continue
      const value = upstreamRes.headers[header]
      if (value !== undefined) res.setHeader(header, value)
    }
    // piped once the headers landed: an upstream content-type makes sniffing the
    // payload, and the sample it withholds, unnecessary.
    pipeStream(res, upstreamRes.statusCode, upstream, report)
  })

  return res
}

/** Declares the body on the response and hands it over as bytes: a string
 * measured, then written, then encoded is three walks of the same payload. */
const declareBody = (res, data) => {
  let payload = data

  if (Buffer.isBuffer(data)) {
    setContentType(res, 'application/octet-stream')
  } else {
    const isJSON = typeof data !== 'string'

    setContentType(
      res,
      isJSON ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8'
    )
    payload = Buffer.from(isJSON ? JSON.stringify(data) : data)
  }

  res.setHeader('content-length', payload.length)
  return payload
}

const create =
  send =>
    (res, statusCode = 200, data = null, options) => {
      if (isStream(data)) return sendStream(res, statusCode, data, options)
      if (!canAnswer(res)) return res

      res.statusCode = statusCode

      if (data === null) return res.end()

      return send(res, declareBody(res, data))
    }

module.exports = create((res, data) => res.end(data))
module.exports.canAnswer = canAnswer
module.exports.create = create
module.exports.isStream = isStream
module.exports.proxy = proxy
module.exports.sendStream = sendStream
module.exports.STREAM_ALLOWED_HEADERS = STREAM_ALLOWED_HEADERS
