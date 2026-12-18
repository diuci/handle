import { expect, it } from 'vitest'
import { getPinyin } from '../src/logic'
import { ensureTestData } from './load-data'

ensureTestData()

it('getPinyin', () => {
  expect(getPinyin('自怨自艾')).toMatchInlineSnapshot(`
    [
      "zi4",
      "yvan4",
      "zi4",
      "yi4",
    ]
  `)
})
