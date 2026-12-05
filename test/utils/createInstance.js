'use strict'

var Seneca = require('seneca')

var Transport = require('../../')

var defaults = {
  default_plugins: {transport: false},
}

// Every instance a test file makes, so that closeAll can close them.
var instances = []

function createInstance (options, transportOptions) {
  options = {...defaults, ...options}

  var instance = Seneca(options).test()
  instance.use(Transport, transportOptions || {})

  instances.push(instance)
  return instance
}

// Close every instance not yet closed, with its listeners and clients,
// so that the test process can exit by itself.
createInstance.closeAll = function closeAll () {
  var open = instances.filter(function (instance) {
    return !instance.flags.closed
  })
  instances = []
  return Promise.all(
    open.map(function (instance) {
      return new Promise(function (resolve) {
        instance.close(function () {
          resolve()
        })
      })
    })
  )
}

module.exports = createInstance
