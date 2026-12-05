'use strict'

var Assert = require('node:assert/strict')
var Fs = require('fs')
const { describe, it, after } = require('node:test')
var Tcp = require('../lib/tcp')
var TransportUtil = require('../lib/transport-utils')
var ChildProcess = require('child_process')
var Path = require('path')
var Net = require('net')
var Os = require('os')

var CreateInstance = require('./utils/createInstance')
var CreateClient = require('./utils/createClient')

// Close the instances the tests leave open, so the process exits by itself.
after(function () {
  return CreateInstance.closeAll()
})

describe('Specific tcp', function () {
  it('client and listen work as expected', function (t, fin) {
    var instance = CreateInstance()

    instance.add('c:1', function (args, done) {
      done(null, { s: '1-' + args.d })
    })

    instance.listen({ type: 'tcp', port: 20102 })

    instance.ready(function () {
      var seneca = this
      var count = 0

      function check() {
        count++

        if (count === 3) {
          seneca.close(fin)
        }
      }

      CreateClient('tcp', 20102, check, 'cln0')
      CreateClient('tcp', 20102, check, 'cln1')
      CreateClient('tcp', 20102, check, 'cln2')
    })
  })

  it('error-passing-tcp', function (t, fin) {
    CreateInstance()
      .add('a:1', function (args, done) {
        done(new Error('bad-wire'))
      })
      .listen({ type: 'tcp', port: 40404 })

    CreateInstance()
      .client({ type: 'tcp', port: 40404 })
      .act('a:1', function (err, out) {
        // Seneca 4 passes the remote error through unwrapped.
        Assert.equal('bad-wire', err.message)
        Assert(!out)
        fin()
      })
  })

  it('can listen on ephemeral port', function (t, done) {
    var seneca = CreateInstance()

    var settings = { tcp: { port: 0, host: '127.0.0.1' } }

    var transportUtil = new TransportUtil({
      callmap: {},
      seneca: seneca,
      options: settings,
    })

    var tcp = Tcp.listen(settings, transportUtil)

    Assert.equal(typeof tcp, 'function')

    tcp.call(seneca, { type: 'tcp' }, function (err) {
      Assert.ifError(err)
      done()
    })
  })

  it(
    'can listen on unix path',
    { skip: /win/.test(process.platform) },
    function (t, done) {
      var sock = '/tmp/seneca.sock'

      if (Fs.existsSync(sock)) {
        Fs.unlinkSync(sock)
      }

      var seneca = CreateInstance()
      var settings = { tcp: { path: sock } }

      var transportUtil = new TransportUtil({
        callmap: {},
        seneca: seneca,
        options: settings,
      })

      var tcp = Tcp.listen(settings, transportUtil)
      Assert.equal(typeof tcp, 'function')

      tcp.call(seneca, { type: 'tcp' }, function (err) {
        Assert.ifError(err)
        done()
      })
    },
  )

  it(
    'listens on a shared transport.path as a unix socket',
    { skip: /win/.test(process.platform) },
    function (t, fin) {
      var sock = Path.join(
        Os.tmpdir(),
        'seneca-shared-' + process.pid + '.sock',
      )

      if (Fs.existsSync(sock)) {
        Fs.unlinkSync(sock)
      }

      // Core copies scalar transport options into every listen
      // configuration, so a shared path reaches the tcp listener.
      var seneca = CreateInstance({ transport: { path: sock } })
      seneca.listen({ type: 'tcp' })

      seneca.ready(function () {
        var conn = Net.connect(sock, function () {
          conn.end()
          seneca.close(fin)
        })
        conn.on('error', fin)
      })
    },
  )

  it(
    'listens on the tcp.path plugin option as a unix socket',
    { skip: /win/.test(process.platform) },
    function (t, fin) {
      var sock = Path.join(
        Os.tmpdir(),
        'seneca-plugin-' + process.pid + '.sock',
      )

      if (Fs.existsSync(sock)) {
        Fs.unlinkSync(sock)
      }

      // Seneca 4.0.0-rc core passes its HTTP default path /act over the
      // plugin option; the plugin option still wins.
      var seneca = CreateInstance({}, { tcp: { path: sock } })
      seneca.listen({ type: 'tcp' })

      seneca.ready(function () {
        var conn = Net.connect(sock, function () {
          conn.end()
          seneca.close(fin)
        })
        conn.on('error', fin)
      })
    },
  )

  it('will retry listening a specified number of times', function (t, done) {
    var seneca1 = CreateInstance()
    var seneca2 = CreateInstance()

    var settings1 = { tcp: { port: 0 } }

    var transportUtil1 = new TransportUtil({
      callmap: {},
      seneca: seneca1,
      options: settings1,
    })

    var tcp1 = Tcp.listen(settings1, transportUtil1)
    Assert.equal(typeof tcp1, 'function')

    tcp1.call(seneca1, { type: 'tcp' }, function (err, address) {
      Assert.ifError(err)

      var settings2 = {
        tcp: {
          port: address.port,
          max_listen_attempts: 10,
          attempt_delay: 10,
        },
      }

      var transportUtil2 = new TransportUtil({
        callmap: {},
        seneca: seneca2,
        options: settings2,
      })
      var tcp2 = Tcp.listen(settings2, transportUtil2)
      Assert.equal(typeof tcp2, 'function')

      setTimeout(function () {
        seneca1.close()
      }, 20)

      tcp2.call(seneca2, { type: 'tcp' }, function (err, address) {
        Assert.ifError(err)
        done()
      })
    })
  })

  it('defaults to 127.0.0.1 for connections', function (t, done) {
    var seneca = CreateInstance()

    var settings = {
      tcp: {
        port: 0,
      },
    }

    var transportUtil = new TransportUtil({
      callmap: {},
      seneca: seneca,
      options: settings,
    })

    var server = Tcp.listen(settings, transportUtil)
    Assert.equal(typeof server, 'function')

    server.call(seneca, { type: 'tcp' }, function (err, address) {
      Assert.ifError(err)
      Assert.equal(address.type, 'tcp')
      settings.tcp.port = address.port
      var client = Tcp.client(settings, transportUtil)
      Assert.equal(typeof client, 'function')
      client.call(seneca, { type: 'tcp' }, function (err) {
        Assert.ifError(err)
        done()
      })
    })
  })

  /*
  it.skip('handles reconnects', function(done) {
    var serverPath = Path.join(__dirname, 'reconnect', 'server.js')
    var clientPath = Path.join(__dirname, 'reconnect', 'client.js')

    var server = ChildProcess.fork(serverPath)
    var client = ChildProcess.fork(clientPath)
    var actedCount = 0

    server.once('message', function(address) {
      client.on('message', function(message) {
        if (!message.acted) {
          return
        }

        actedCount++
        server.kill('SIGKILL')
        setTimeout(function() {
          server = ChildProcess.fork(serverPath, [address.port])
        }, 500)
      })
      client.send({ port: address.port })

      var finish = function() {
        Assert.equal(actedCount, 1)
        server.kill('SIGKILL')
        client.kill('SIGKILL')
        done()
        finish = function() {}
      }

      setTimeout(finish, 2000)
    })
  })
*/
})
