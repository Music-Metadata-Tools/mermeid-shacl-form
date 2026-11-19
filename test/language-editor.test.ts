import { expect, waitUntil } from '@open-wc/testing'
import { RokitInput } from '@ro-kit/ui-widgets'
import { Parser } from 'n3'
import { ShaclForm } from '../src/form'
import { bind } from './util'
import '../src/form'

describe('language tag editors', () => {
    let form: ShaclForm

    async function create(mode = 'edit', constraints = '') {
        form = document.createElement('shacl-form') as ShaclForm
        form.dataset.mode = mode
        form.dataset.submitButton = 'Submit'
        document.body.appendChild(form)
        await bind(form, `
            @prefix sh: <http://www.w3.org/ns/shacl#> .
            @prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
            <urn:Root> a sh:NodeShape ; sh:property [
                sh:path <urn:label> ; sh:datatype rdf:langString ; sh:maxCount 1 ${constraints}
            ] .
        `, 'urn:Root')
        const editor = form.form.querySelector<RokitInput>('.editor')!
        await editor.updateComplete
        return editor
    }

    async function changeLanguage(language: HTMLInputElement | HTMLSelectElement, value: string) {
        const changed = new Promise<Event>(resolve => form.addEventListener('change', resolve, { once: true }))
        language.value = value
        language.dispatchEvent(new Event('change', { bubbles: true }))
        await changed
    }

    afterEach(() => form.remove())

    it('accepts and serializes long, unassigned, private-use and grandfathered tags', async () => {
        const editor = await create()
        const language = form.form.querySelector<HTMLInputElement>('.lang-chooser')!
        expect(language.maxLength).to.equal(-1)
        editor.value = 'Text'
        for (const tag of ['zh-Hant-TW', 'xx', 'x-project', 'i-klingon']) {
            await changeLanguage(language, tag)
            expect(language.validity.valid).to.equal(true)
            const quad = new Parser().parse(form.serialize()).find(quad => quad.predicate.value === 'urn:label')!
            expect(quad.object.termType).to.equal('Literal')
            expect((quad.object as { language: string }).language).to.equal(tag.toLowerCase())
        }
    })

    it('blocks malformed language tags on submit and accepts a correction', async () => {
        const editor = await create()
        const language = form.form.querySelector<HTMLInputElement>('.lang-chooser')!
        editor.value = 'Text'
        await changeLanguage(language, 'de_DE')
        expect(language.validity.customError).to.equal(true)
        let submitted = false
        form.addEventListener('submit', () => { submitted = true })
        const invalid = new Promise<Event>(resolve => language.addEventListener('invalid', resolve, { once: true }))
        form.form.querySelector<HTMLElement>('.submit-button')!.click()
        await invalid
        expect(submitted).to.equal(false)

        await changeLanguage(language, 'de-CH')
        expect(language.validity.valid).to.equal(true)
        form.form.querySelector<HTMLElement>('.submit-button')!.click()
        await waitUntil(() => submitted)
    })

    it('validates typed and programmatic language changes and requires a tag for text', async () => {
        const editor = await create()
        const language = form.form.querySelector<HTMLInputElement>('.lang-chooser')!
        language.value = 'de_DE'
        language.dispatchEvent(new Event('input', { bubbles: true }))
        expect(language.validity.customError).to.equal(true)
        language.value = 'xx'
        await form.validate()
        expect(language.validity.valid).to.equal(true)
        language.value = ''
        editor.value = 'Text'
        await form.validate()
        expect(language.validity.valueMissing).to.equal(true)
        editor.value = ''
        await form.validate()
        expect(language.validity.valid).to.equal(true)
    })

    it('keeps sh:languageIn as the permitted-language dropdown', async () => {
        const editor = await create('edit', '; sh:languageIn ( "en" "de" )')
        const language = form.form.querySelector<HTMLSelectElement>('.lang-chooser')!
        expect(language.tagName).to.equal('SELECT')
        expect(Array.from(language.options, option => option.value)).to.deep.equal(['en', 'de'])
        editor.value = 'Text'
        await changeLanguage(language, 'de')
        expect(editor.dataset.lang).to.equal('de')
        await changeLanguage(language, 'xx')
        expect(language.validity.valueMissing).to.equal(true)
    })

    it('validates free-form query languages before creating language-tagged criteria', async () => {
        const editor = await create('query')
        const language = form.form.querySelector<HTMLInputElement>('.query-language')!
        expect(language.maxLength).to.equal(-1)
        editor.value = 'Text'
        for (const tag of ['zh-Hant-TW', 'xx', 'x-project', 'i-klingon']) {
            language.value = tag
            const query = form.getQuery()
            expect(query.criteria).to.have.length(1)
            expect((query.criteria[0].value as { language: string }).language).to.equal(tag.toLowerCase())
        }
        language.value = 'de_DE'
        expect(form.getQuery().criteria).to.have.length(0)
        expect(language.validity.customError).to.equal(true)
        language.value = 'de-CH'
        expect(form.getQuery().criteria).to.have.length(1)
        expect(language.validity.valid).to.equal(true)
    })
})
