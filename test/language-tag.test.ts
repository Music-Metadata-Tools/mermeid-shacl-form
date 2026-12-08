import { expect } from '@open-wc/testing'
import { isWellFormedLanguageTag, validateLanguageTagInput } from '../src/language-tag'

describe('BCP 47 language tag syntax', () => {
    for (const tag of [
        'en', 'xx', 'de-CH', 'zh-Hant-TW', 'sr-Latn-RS', 'es-419', 'de-CH-1901',
        'sl-rozaj-biske-1994', 'zh-cmn-Hans-CN', 'en-a-aaa-b-bbb-x-private',
        'en-u-ca-gregory', 'en-x-project', 'x-project', 'X-Private', 'i-klingon',
        'I-DEFAULT', 'en-GB-oed', 'sgn-BE-FR', 'zh-min-nan', 'abcdefgh',
        'en-x-private1-private2-private3-private4-private5'
    ]) {
        it(`accepts ${tag}`, () => {
            expect(isWellFormedLanguageTag(tag)).to.equal(true)
        })
    }

    for (const tag of [
        '', 'e', 'de_DE', ' en', 'en ', 'en\n', 'en\r\n', 'en--US', '-en', 'en-',
        'en/US', '中文', '123', 'abcdefghi', 'en-US-Latn', 'en-12345abcd',
        'en-a', 'en-a-b', 'x', 'x-', 'x-123456789', 'i-madeup', 'sgn-BE-FR-extra'
    ]) {
        it(`rejects ${JSON.stringify(tag)}`, () => {
            expect(isWellFormedLanguageTag(tag)).to.equal(false)
        })
    }

    it('clears its own error after a correction without clearing application errors', () => {
        const input = document.createElement('input')
        input.value = 'de_DE'
        validateLanguageTagInput(input)
        expect(input.validity.customError).to.equal(true)
        input.value = 'de-CH'
        validateLanguageTagInput(input)
        expect(input.validity.valid).to.equal(true)
        input.setCustomValidity('Application error')
        validateLanguageTagInput(input)
        expect(input.validationMessage).to.equal('Application error')
    })
})
