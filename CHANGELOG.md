# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### 3.2.12 (2026-12-26)


### Bug Fixes

* drop the range and etag of a body got 16 decoded ([#36](https://github.com/Kikobeats/send-http/issues/36)) ([680c1d1](https://github.com/Kikobeats/send-http/commit/680c1d1afa4568afc1dddcdecb6a3302870ffbf4))

### 3.2.11 (2026-10-28)

### 3.2.10 (2026-10-28)

### 3.2.9 (2026-10-28)

### 3.2.8 (2026-10-27)

### 3.2.7 (2026-10-27)

### 3.2.6 (2026-10-27)

### 3.2.5 (2026-08-09)


### Bug Fixes

* drop allowlisted content-length after decoding ([#25](https://github.com/Kikobeats/send-http/issues/25)) ([03f4bf0](https://github.com/Kikobeats/send-http/commit/03f4bf0a82d953d9cfabf4c28b24b2adb2622ebc)), closes [#24](https://github.com/Kikobeats/send-http/issues/24)

### 3.2.4 (2026-08-05)


### Bug Fixes

* omit content-length when proxying streams ([#24](https://github.com/Kikobeats/send-http/issues/24)) ([50a62a4](https://github.com/Kikobeats/send-http/commit/50a62a400c55bd6eb48eaddf14ece01197a86153))

### 3.2.3 (2026-08-03)

### 3.2.2 (2026-08-02)


### Bug Fixes

* relay answered streams and the headers that describe the body ([#22](https://github.com/Kikobeats/send-http/issues/22)) ([8ed25d5](https://github.com/Kikobeats/send-http/commit/8ed25d57ab68fbaf3a98d5c37aa1952c28abdd06))

### 3.2.1 (2026-07-30)

## 3.2.0 (2026-07-30)


### Features

* default the proxy allowlist ([a6498e4](https://github.com/Kikobeats/send-http/commit/a6498e4c5b45417c5245ad9c3f67836c30c68206))

## 3.1.0 (2026-07-30)


### Features

* expose canAnswer ([0e3703c](https://github.com/Kikobeats/send-http/commit/0e3703c31f5325c73b18ff2f7624e23090b8ccb8))

### 3.0.2 (2026-07-30)

### 3.0.1 (2026-07-30)

## [3.0.0](https://github.com/Kikobeats/send-http/compare/v2.0.0...v3.0.0) (2026-07-30)


### ⚠ BREAKING CHANGES

* a stream failing before anything reached the client closes the
response without the error instead of destroying it with one, an `onError` that
writes a reply now suppresses the teardown, and sending into an already closed
response destroys the stream instead of throwing.

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01FTLnkWiboJXez4BcK2JikW

### Features

* add proxy ([f7f056c](https://github.com/Kikobeats/send-http/commit/f7f056cbd6af49e90a7565c346a369c74a900741))

## 2.0.0 (2026-07-29)


### ⚠ BREAKING CHANGES

* engines moves from node >= 18 to node >= 24, required by
file-type via @kikobeats/set-content-type. send-http also stops being
dependency free, and a streamed body no longer defaults to
application/octet-stream: an unrecognized payload now has no content-type.

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01FCxsnS9h1VeVbsvUuyDyGU

* test: keep the abort tests ahead of the detection sample

The client-abort tests dribbled five byte chunks, which the content-type
sample holds back, so the client never received the byte it aborts on and
the test timed out instead of exercising the teardown.

Also raises the floor to 1.0.6, the release that detects across chunk
boundaries; ~1.0.3 still allowed the version that only read the first one.

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01FCxsnS9h1VeVbsvUuyDyGU

* refactor: skip the sniffer when the content-type is already set

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RKFc8LpHGgBgK7TL2EhGMv

* refactor: drop the redundant content-type guard and fold the duplicated stream tests

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RKFc8LpHGgBgK7TL2EhGMv

* refactor: let sendStream own the status code and cover both senders midway

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RKFc8LpHGgBgK7TL2EhGMv

* refactor: assert the sendStream return value in place

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RKFc8LpHGgBgK7TL2EhGMv

* refactor: destructure sendStream from the single require

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RKFc8LpHGgBgK7TL2EhGMv

### Features

* add sendStream ([#20](https://github.com/Kikobeats/send-http/issues/20)) ([6bd4944](https://github.com/Kikobeats/send-http/commit/6bd4944672805125ce2f1470d52621ef6e2f7558))

### 1.0.7 (2026-07-28)

### 1.0.6 (2023-10-23)

### 1.0.5 (2023-09-07)

### 1.0.4 (2023-04-24)

### 1.0.3 (2023-03-28)

### 1.0.2 (2023-02-05)

### 1.0.1 (2023-01-22)

## [1.0.0](https://github.com/Kikobeats/send-http/compare/v0.0.1...v1.0.0) (2022-12-01)

### 0.0.1 (2022-12-01)
