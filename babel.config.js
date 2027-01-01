module.exports = (api) => {
  api.cache.using(() => process.env.NODE_ENV)

  return {
    presets: [
      [
        '@babel/preset-env',
        {
          modules: 'commonjs',
          targets: { node: 'current' },
        },
      ],
      '@babel/preset-typescript',
    ],
  }
}
