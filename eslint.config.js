const reactNativeConfig = require('@react-native/eslint-config/flat')
const prettierPlugin = require('eslint-plugin-prettier')

module.exports = [
  ...reactNativeConfig,
  {
    files: ['src/**/*.{js,ts,tsx}', 'plugin/**/*.{js,ts,tsx}'],
    plugins: {
      prettier: prettierPlugin,
    },
    rules: {
      'prettier/prettier': [
        'error',
        {
          quoteProps: 'consistent',
          singleQuote: true,
          tabWidth: 2,
          trailingComma: 'es5',
          useTabs: false,
        },
      ],
    },
  },
  {
    files: ['plugin/index.js'],
    languageOptions: {
      parserOptions: {
        requireConfigFile: false,
      },
    },
    rules: {
      'ft-flow/define-flow-type': 'off',
      'ft-flow/use-flow-type': 'off',
    },
  },
]
