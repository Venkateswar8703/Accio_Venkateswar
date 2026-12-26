function readIndex(index, files) {
  if (!Array.isArray(index) || !index.length) throw Error('Empty claim index')
  const ids = new Set()
  return index.map(({ claim_id: id, policy_number: policy, files: names }) => {
    if (
      !/^CLM\d+$/.test(id) ||
      ids.has(id) ||
      !Array.isArray(names) ||
      !names.length
    )
      throw Error('Invalid claim index')
    ids.add(id)
    const docs = names.map((name) => {
      const file = files.get('claims/' + id + '/' + name)
      if (!file || !/^\w+\.(jpg|pdf)$/i.test(name))
        throw Error('Check documents for ' + id)
      return file
    })
    return { id, policy, docs }
  })
}
if (typeof module !== 'undefined') module.exports = readIndex
