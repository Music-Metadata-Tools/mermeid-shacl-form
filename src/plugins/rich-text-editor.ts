import { Plugin, PluginOptions } from '../plugin.js'
import { aggregatedMinCount, ShaclPropertyTemplate } from '../property-template.js'
import { Term } from '@rdfjs/types'
import css from './rich-text-editor.css?raw'

export class RichTextEditorPlugin extends Plugin {
    constructor(options: PluginOptions) {
        super(options, css)
    }

    createEditor(template: ShaclPropertyTemplate, value?: Term): HTMLElement {
        const required = aggregatedMinCount(template) > 0
        return template.config.theme.createRichTextEditor(template.label, value || null, required, template)
    }
}
