// RFC 5646 section 2.1: syntax only, without checking the IANA registry.
const languageTagSyntax = new RegExp([
    '^(?:',
    '(?:[a-z]{2,3}(?:-[a-z]{3}){0,3}|[a-z]{4}|[a-z]{5,8})', // language and extlang
    '(?:-[a-z]{4})?', // script
    '(?:-(?:[a-z]{2}|[0-9]{3}))?', // region
    '(?:-(?:[a-z0-9]{5,8}|[0-9][a-z0-9]{3}))*', // variants
    '(?:-[0-9a-wy-z](?:-[a-z0-9]{2,8})+)*', // extensions (except x)
    '(?:-x(?:-[a-z0-9]{1,8})+)?', // private use after a language
    '|x(?:-[a-z0-9]{1,8})+', // private use only
    ')$'
].join(''), 'i')

// The irregular grandfathered tags are a fixed part of the RFC's grammar.
// Regular grandfathered tags already match languageTagSyntax.
const irregularTags = new Set([
    'en-gb-oed', 'i-ami', 'i-bnn', 'i-default', 'i-enochian', 'i-hak',
    'i-klingon', 'i-lux', 'i-mingo', 'i-navajo', 'i-pwn', 'i-tao', 'i-tay',
    'i-tsu', 'sgn-be-fr', 'sgn-be-nl', 'sgn-ch-de'
])

export function isWellFormedLanguageTag(tag: string): boolean {
    // Compare the whole match because JavaScript's $ also matches before a final newline.
    return irregularTags.has(tag.toLowerCase()) || languageTagSyntax.exec(tag)?.[0] === tag
}

const languageTagError = 'Enter a well-formed BCP 47 language tag (e.g. en or de-CH).'

export function validateLanguageTagInput(input: HTMLInputElement): void {
    if (input.validity.customError && input.validationMessage !== languageTagError) {
        return
    }
    // Whether an empty tag is allowed is controlled by the input's required flag.
    input.setCustomValidity(input.value && !isWellFormedLanguageTag(input.value) ? languageTagError : '')
}
