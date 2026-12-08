import { ShaclForm as FormBase } from './form.js'
import { MermeidTheme } from './mermeid.js'

export * from './exports.js'
export { MermeidTheme } from './mermeid.js'

export class ShaclForm extends FormBase {
    constructor() {
        super()
        this.config.theme = new MermeidTheme()
    }
}

if (!window.customElements.get('shacl-form')) {
    window.customElements.define('shacl-form', ShaclForm)
}
