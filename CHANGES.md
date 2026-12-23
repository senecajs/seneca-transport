# Changes

## 9.0.0 2026-11-20

First version published as `@seneca/transport`. Versions up to 8.3.0
were published as `seneca-transport`. Version 8.4.0 was never published;
its changes are part of this release.

* Seneca 4: the peer dependency is `seneca` `^4.0.0`, and Seneca 3 is no
  longer supported. Seneca 3 users stay on `seneca-transport@8`:
  `seneca@3.38.0` depends on `seneca-transport` `^8.3.0` and loads it by
  itself.
* Renamed from `seneca-transport` to `@seneca/transport`.
* Node.js 24 or later (`engines.node` `>=24`).
* Remote errors reach the caller unwrapped, with their own `message`,
  `name`, `code` and `details`, over both HTTP and TCP (B12). The error
  is sent without the Seneca 4 `meta$` property, which could not be
  serialized: on Seneca 4, `seneca-transport` 8.3.0 replies to a failed
  remote action over HTTP with "Response Error: 500 Internal Server
  Error" and no `code`. A non-2xx HTTP response from a Seneca listener
  (marked by the `seneca-kind: res` header) is read for its error body;
  any other non-2xx response, such as one from a proxy, fails the call
  straight away with the HTTP error.
* The exported `transport/utils` object keeps the helpers of the Seneca 4
  core export (`externalize_msg`, `externalize_reply`, `internalize_msg`,
  `internalize_reply`, `info`), and `stringifyJSON` and `parseJSON` also
  accept the single argument core form. Transport plugins written against
  the core export no longer break when this plugin is loaded.
* The transaction id of an inbound message is set on the delegate's
  `fixedmsg`, read as `fixedmsg ?? fixedargs`, so Seneca 4.0.0 does not
  warn about `fixedargs` (D6).
* Seneca 4 deprecation warnings from the plugin's own code are removed:
  `seneca.util.deep` replaces `seneca.util.deepextend` (D2), and
  `seneca.list` replaces `seneca.findpins` in `listen_topics` (D1). Use
  the transport type `web`: Seneca 4.0.0 maps `http` and `direct` to
  `web` with a deprecation warning (D5). The plugin still registers
  hooks for both names.
* Entities: the required peer dependency `seneca-entity` `>=28` is
  replaced by an optional peer dependency `@seneca/entity` `^29.0.0`.
  The plugin only uses `seneca.make$` when it is there. The old peer made
  npm install `seneca-entity` 28, which Seneca 4 rejects with
  `plugin_gubu_shape`.
* Close hooks are registered on `sys:seneca,cmd:close`, so listeners and
  client connections are released by `seneca.close()`.
* The TCP listener ignores the path `/act` when the shared
  `transport.path` option is also `/act` (a default of the Seneca 4
  release candidates, where it made the listener open a UNIX socket
  instead of its port). The plugin's `tcp.path` is used instead, if set.
* A pinned client built by `make_client` without an `id` no longer fails
  with `ReferenceError: self is not defined`.
* `CHANGES.md` is included in the package.
* Development: tests load `@seneca/entity`; removed the unused
  development dependencies `@hapi/joi` and `bench` and the
  `seneca-transport-test` 1.x dependency with the two scripts that used
  it and never ran; removed the benchmark scripts, which do not run on
  Seneca 4; the manual demo scripts in `test/stubs` load the transport.
  Removed Travis CI configuration and the coveralls script.
* Documentation reorganized following the Diátaxis structure (see
  `docs/`), and updated for this release.
* Tested: the test suite against the Seneca 4.0.0 release code on Node.js
  26 on Linux.
* Tests run on the Node.js test runner (`node:test`) with
  `node:assert/strict`, in place of @hapi/lab and @hapi/code, which are
  removed from the development dependencies. The 31 tests are the same.
  `npm test` keeps the 70% coverage threshold, now as
  `--test-coverage-lines=70` over `transport.js` and `lib/`. Two
  assertions changed with strict equality: the `http-query` test
  expects query string values as the strings `'1'` and `'2'`, and the
  `remote-fail-unwrapped` tests accept `err.orig` as `null` or
  `undefined`, as the loose check did. The repository has an `.nvmrc`
  that selects Node.js 24.
* The test files close the Seneca instances they make, with their
  listeners and clients, in an `after` hook, so the test runner no longer
  needs `--test-force-exit`. That flag ends a test file once the tests
  known so far are done, so a test added later could go unreported.
* The `http errors` test replaces `http.request` with `mock.method` from
  `node:test`, in place of sinon, which is removed from the development
  dependencies. The `createClient` test helper uses `node:assert/strict`.
* A pattern value matches a message value of the same type only on
  Seneca 4, and the values of a query string are strings. With an action
  for `cmd:get,id:7`, the request `/act?cmd=get&id=7` ran it on Seneca 3
  and now fails with `act_not_found`. Add the action for `id:"7"`, or send
  the number in the JSON body or in `msg$`, as in `msg$=cmd:get,id:7`.
  Query values such as `role=color` are not affected. The transport does
  not guess the type of a query value, so that a value such as `02134`
  is never altered.

## 2.1.0 2016-08-25

* Removed seneca-chain dependency PR#115
* Updated dependencies
* Added Seneca 3 and Node 6 support
* Dropped Node 0.10, 0.12, 5 support

## 2.0.0 2016-08-12

* Fix tcp transport breaks seneca mesh
* Dropped support for Node 0.10, 0.12
* Dependencies update

## 1.3.0

* Documentation update
* Dependencies update
* Tests fixes
