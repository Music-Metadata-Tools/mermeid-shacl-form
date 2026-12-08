import { Term } from '@rdfjs/types'
import { ShaclPropertyTemplate } from './property-template.js'
import { InputListEntry } from './theme.js'
import { DefaultTheme } from './theme.default.js'
import css from './mermeid.css?raw'

// MerMEId theme: inherits all editors and RDF term handling from DefaultTheme and only
// overrides styling, buttons and the quick-add button on class-based list editors.

// Tracks how many quick-add dialogs are currently open (supports nesting).
// All registered quick-add buttons are disabled while this is > 0.
let _quickAddOpenCount = 0
const _quickAddButtons = new Set<HTMLButtonElement>()

function _setAllQuickAddButtonsDisabled(disabled: boolean) {
    for (const btn of _quickAddButtons) {
        if (btn.isConnected) {
            btn.disabled = disabled
        } else {
            _quickAddButtons.delete(btn)
        }
    }
}

document.addEventListener('shacl-form:quick-add-closed', () => {
    _quickAddOpenCount = Math.max(0, _quickAddOpenCount - 1)
    if (_quickAddOpenCount === 0) {
        _setAllQuickAddButtonsDisabled(false)
    }
})

export class MermeidTheme extends DefaultTheme {
    constructor(overriddenCss?: string) {
        super(overriddenCss ? overriddenCss : css)
    }

    createListEditor(label: string, value: Term | null, required: boolean, listEntries: InputListEntry[], template?: ShaclPropertyTemplate): HTMLElement {
        const result = super.createListEditor(label, value, required, listEntries, template)
        const editor = result.querySelector<HTMLElement>(':scope > .editor')
        if (editor && template?.class && template.config.editMode && !template.readonly && isQuickAddAllowed(template.class.value)) {
            editor.insertAdjacentElement('afterend', createQuickAddButton(label, template))
        }
        return result
    }

    createButton(label: string, _: boolean): HTMLElement {
        const button = document.createElement('button')
        button.type = 'button'
        button.innerHTML = label
        return button
    }
}

// The host application (MerMEId-MeLODy) may restrict quick-add to its configured entity types.
function isQuickAddAllowed(classIri: string): boolean {
    const allowlist = (globalThis as { __MERMEID_ENTITY_TYPE_ALLOWLIST__?: string[] }).__MERMEID_ENTITY_TYPE_ALLOWLIST__
    return !Array.isArray(allowlist) || allowlist.includes(classIri) || allowlist.includes(classIri.replace(/Entity$/, ''))
}

// Dispatches 'shacl-form:quick-add' (composed) from the list editor for the host application, which
// answers with 'shacl-form:quick-add-closed' on document when its dialog closes.
// The editor is looked up on click, because ShaclProperty.refreshClassInstances() replaces the
// list editor element while keeping this button.
function createQuickAddButton(label: string, template: ShaclPropertyTemplate): HTMLButtonElement {
    const classIri = template.class!.value
    const quickAddButton = document.createElement('button')
    quickAddButton.type = 'button'
    quickAddButton.classList.add('quick-add')
    quickAddButton.title = `Create new ${label}`
    quickAddButton.setAttribute('aria-label', `Create new ${label}`)
    quickAddButton.innerHTML = '&#xFF0B;'
    _quickAddButtons.add(quickAddButton)
    if (_quickAddOpenCount > 0) {
        quickAddButton.disabled = true
    }
    quickAddButton.addEventListener('click', (event) => {
        const editor = quickAddButton.parentElement?.querySelector<HTMLElement>(':scope > .editor')
        if (quickAddButton.disabled || !editor) {
            return
        }
        event.preventDefault()
        event.stopPropagation()
        _quickAddOpenCount++
        _setAllQuickAddButtonsDisabled(true)
        editor.dispatchEvent(new CustomEvent('shacl-form:quick-add', {
            detail: {
                classIri,
                path: template.path || null,
                label,
                editorId: editor.id
            },
            bubbles: true,
            composed: true
        }))
    })
    return quickAddButton
}
