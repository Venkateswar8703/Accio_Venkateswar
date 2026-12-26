// Read-only SOAP client. Operation names and result keys are configured from a verified WSDL.
function memberReader(client, env) {
  let token, login
  async function call(name, args) {
    const operation = client[name + 'Async']
    if (typeof operation !== 'function')
      throw Error('Check configured WSDL operation')
    const [response] = await operation.call(client, args, { timeout: 10000 })
    return response
  }
  async function authenticate() {
    if (!login)
      login = call(env.CORE_LOGIN_METHOD, {
        username: env.CORE_USER,
        password: env.CORE_PASSWORD,
      })
        .then((result) => {
          token = result[env.CORE_TOKEN_KEY]
          if (typeof token !== 'string' || !token)
            throw Error('Missing SOAP session')
        })
        .finally(() => {
          login = null
        })
    return login
  }
  return async (policy) => {
    if (!/^[A-Z0-9-]{4,32}$/i.test(policy)) throw Error('Invalid policy number')
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!token) await authenticate()
      const used = token
      try {
        const result = await call(env.CORE_MEMBER_METHOD, {
          [env.CORE_SESSION_PARAM]: used,
          [env.CORE_POLICY_PARAM]: policy,
        })
        const member = result[env.CORE_MEMBER_KEY]
        if (!member || typeof member !== 'object')
          throw Error('Check member response mapping')
        return member
      } catch (e) {
        const fault = e.root?.Envelope?.Body?.Fault?.faultstring || e.message
        if (
          attempt ||
          !/session expired|invalid session|token expired/i.test(fault)
        )
          throw e
        if (token === used) token = null
      }
    }
  }
}
async function connect(env) {
  for (const key of [
    'WSDL',
    'USER',
    'PASSWORD',
    'LOGIN_METHOD',
    'MEMBER_METHOD',
    'TOKEN_KEY',
    'SESSION_PARAM',
    'POLICY_PARAM',
    'MEMBER_KEY',
  ])
    if (!env['CORE_' + key]) throw Error('Missing CORE_' + key)
  if (new URL(env.CORE_WSDL).protocol !== 'https:')
    throw Error('HTTPS WSDL required')
  const client = await require('soap').createClientAsync(env.CORE_WSDL, {
    wsdl_options: { timeout: 10000 },
  })
  return memberReader(client, env)
}
module.exports = { connect, memberReader }
