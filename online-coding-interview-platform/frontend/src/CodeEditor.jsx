import React, { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, basicSetup } from "codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { java } from "@codemirror/lang-java";

const languageExtensions = {
    javascript,
    python,
    java,
};

export default function CodeEditor({ value, language, onChange }) {
    const editorRef = useRef(null);
    const viewRef = useRef(null);

    // Create / recreate editor when language changes
    useEffect(() => {
        if (!editorRef.current) return;

        // Destroy any previous view
        if (viewRef.current) {
            viewRef.current.destroy();
            viewRef.current = null;
        }

        const lang = (languageExtensions[language] || javascript)();

        const state = EditorState.create({
            doc: value,
            extensions: [
                basicSetup,
                lang,
                EditorView.updateListener.of((update) => {
                    if (update.docChanged) {
                        const doc = update.state.doc.toString();
                        onChange(doc);
                    }
                }),
            ],
        });

        const view = new EditorView({
            state,
            parent: editorRef.current,
        });

        viewRef.current = view;

        return () => {
            if (viewRef.current) {
                viewRef.current.destroy();
                viewRef.current = null;
            }
        };
        // language only – value is handled in a separate effect
    }, [language]);

    // Keep external `value` in sync (e.g. from WebSocket)
    useEffect(() => {
        const view = viewRef.current;
        if (!view) return;

        const current = view.state.doc.toString();
        if (current !== value) {
            view.dispatch({
                changes: { from: 0, to: current.length, insert: value },
            });
        }
    }, [value]);

    return (
        <div
            ref={editorRef}
            style={{
                height: "100%",
                width: "100%",
                border: "1px solid #555",
                background: "#1e1e1e",
            }}
        />
    );
}
