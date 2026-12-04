'use strict'

var Assert = require('node:assert/strict')
var Seneca = require('seneca')
var Transport = require('../../')

var client = Seneca({ log: 'silent', default_plugins: { transport: false } })
client.use(Transport)

process.on('message', function (address) {
  if (!address.port) {
    return
  }

  client.ready(function () {
    client.client({type: 'tcp', port: address.port})
    client.act({ foo: 'bar' }, function (err, message) {
      Assert.ifError(err)
      Assert.equal(message.result, 'bar')
      process.send({ acted: true })
    })
  })
})
