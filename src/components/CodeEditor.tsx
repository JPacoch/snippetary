import { useEffect, useRef } from "react";
import { Compartment, EditorState } from "@codemirror/state";
import {
  EditorView,
  crosshairCursor,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  rectangularSelection,
} from "@codemirror/view";
import {
  HighlightStyle,
  bracketMatching,
  foldGutter,
  foldKeymap,
  indentOnInput,
  syntaxHighlighting,
} from "@codemirror/language";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands";
import {
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
} from "@codemirror/autocomplete";
import { highlightSelectionMatches, searchKeymap } from "@codemirror/search";
import { tags as t } from "@lezer/highlight";
import { getLanguageExtension } from "../lib/languages";
import type { ThemeMode } from "../types/snippet";

const linearDarkTheme = EditorView.theme(
  {
    "&": {
      color: "#E4E7F0",
      backgroundColor: "#0D0E11",
      height: "100%",
    },
    ".cm-content": {
      caretColor: "#7C89EC",
      padding: "14px 0 36px 0",
      lineHeight: "1.62",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#7C89EC",
      borderLeftWidth: "1.8px",
    },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(108, 121, 224, 0.28)",
      },
    ".cm-activeLine": {
      backgroundColor: "rgba(255, 255, 255, 0.03)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(255, 255, 255, 0.04)",
      color: "#C4C9D8",
    },
    ".cm-gutters": {
      backgroundColor: "#0D0E11",
      color: "#4B5063",
      borderRight: "1px solid rgba(255, 255, 255, 0.06)",
      paddingRight: "6px",
      minWidth: "44px",
    },
    ".cm-lineNumbers .cm-gutterElement": {
      paddingLeft: "12px",
      paddingRight: "6px",
      fontSize: "11.5px",
    },
    ".cm-foldGutter .cm-gutterElement": {
      padding: "0 3px",
      color: "#4B5063",
    },
    ".cm-matchingBracket, .cm-nonmatchingBracket": {
      backgroundColor: "rgba(108, 121, 224, 0.22)",
      outline: "1px solid rgba(108, 121, 224, 0.45)",
      borderRadius: "2px",
    },
    ".cm-selectionMatch": {
      backgroundColor: "rgba(108, 121, 224, 0.16)",
      borderRadius: "2px",
    },
    ".cm-panels": {
      backgroundColor: "#14151A",
      color: "#E4E7F0",
      borderTop: "1px solid rgba(255, 255, 255, 0.08)",
    },
    ".cm-searchMatch": {
      backgroundColor: "rgba(242, 201, 76, 0.22)",
      outline: "1px solid rgba(242, 201, 76, 0.45)",
    },
    ".cm-tooltip": {
      backgroundColor: "#171920",
      border: "1px solid rgba(255, 255, 255, 0.1)",
      borderRadius: "8px",
      boxShadow: "0 12px 32px rgba(0, 0, 0, 0.5)",
    },
  },
  { dark: true },
);

const linearDarkHighlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword], color: "#9EA7F5" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#6DC5F7" },
  { tag: [t.typeName, t.className, t.namespace, t.tagName], color: "#58D1C4" },
  { tag: [t.string, t.special(t.string), t.regexp], color: "#7ED3A4" },
  { tag: [t.number, t.bool, t.null, t.atom], color: "#F2B872" },
  { tag: [t.propertyName, t.attributeName], color: "#C6CCF2" },
  { tag: [t.variableName], color: "#E4E7F0" },
  { tag: [t.operator, t.punctuation], color: "#8C92A8" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "#5D6378", fontStyle: "italic" },
  { tag: [t.meta, t.annotation], color: "#D498F0" },
  { tag: [t.heading], color: "#EEF0F6", fontWeight: "600" },
  { tag: [t.strong], fontWeight: "600", color: "#EEF0F6" },
  { tag: [t.emphasis], fontStyle: "italic" },
  { tag: [t.link, t.url], color: "#7C89EC", textDecoration: "underline" },
  { tag: [t.invalid], color: "#EF5F63" },
]);

const linearLightTheme = EditorView.theme(
  {
    "&": {
      color: "#1B1D24",
      backgroundColor: "#FFFFFF",
      height: "100%",
    },
    ".cm-content": {
      caretColor: "#5E6AD2",
      padding: "14px 0 36px 0",
      lineHeight: "1.62",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#5E6AD2",
      borderLeftWidth: "1.8px",
    },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(94, 106, 210, 0.18)",
      },
    ".cm-activeLine": {
      backgroundColor: "rgba(15, 23, 42, 0.028)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(15, 23, 42, 0.04)",
      color: "#3F4452",
    },
    ".cm-gutters": {
      backgroundColor: "#FFFFFF",
      color: "#A0A6B5",
      borderRight: "1px solid rgba(0, 0, 0, 0.06)",
      paddingRight: "6px",
      minWidth: "44px",
    },
    ".cm-lineNumbers .cm-gutterElement": {
      paddingLeft: "12px",
      paddingRight: "6px",
      fontSize: "11.5px",
    },
    ".cm-matchingBracket, .cm-nonmatchingBracket": {
      backgroundColor: "rgba(94, 106, 210, 0.16)",
      outline: "1px solid rgba(94, 106, 210, 0.4)",
      borderRadius: "2px",
    },
    ".cm-selectionMatch": {
      backgroundColor: "rgba(94, 106, 210, 0.12)",
      borderRadius: "2px",
    },
    ".cm-panels": {
      backgroundColor: "#F7F8FA",
      color: "#1B1D24",
      borderTop: "1px solid rgba(0, 0, 0, 0.08)",
    },
    ".cm-tooltip": {
      backgroundColor: "#FFFFFF",
      border: "1px solid rgba(0, 0, 0, 0.1)",
      borderRadius: "8px",
      boxShadow: "0 10px 28px rgba(15, 23, 42, 0.12)",
    },
  },
  { dark: false },
);

const linearLightHighlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword], color: "#5E4AD2" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#0B69C7" },
  { tag: [t.typeName, t.className, t.namespace, t.tagName], color: "#0D7C72" },
  { tag: [t.string, t.special(t.string), t.regexp], color: "#1C7D4F" },
  { tag: [t.number, t.bool, t.null, t.atom], color: "#B85C00" },
  { tag: [t.propertyName, t.attributeName], color: "#3948A3" },
  { tag: [t.variableName], color: "#1B1D24" },
  { tag: [t.operator, t.punctuation], color: "#6B7280" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "#8C93A4", fontStyle: "italic" },
  { tag: [t.meta, t.annotation], color: "#8B39BD" },
  { tag: [t.heading], color: "#14151A", fontWeight: "600" },
  { tag: [t.strong], fontWeight: "600" },
  { tag: [t.emphasis], fontStyle: "italic" },
  { tag: [t.link, t.url], color: "#5E6AD2", textDecoration: "underline" },
  { tag: [t.invalid], color: "#D9383E" },
]);

interface CodeEditorProps {
  fragmentKey: string;
  value: string;
  language: string;
  theme: ThemeMode;
  fontSize?: number;
  readOnly?: boolean;
  onChange: (code: string) => void;
}

export function CodeEditor({
  fragmentKey,
  value,
  language,
  theme,
  fontSize = 13,
  readOnly = false,
  onChange,
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const languageCompartment = useRef(new Compartment());
  const themeCompartment = useRef(new Compartment());
  const fontSizeCompartment = useRef(new Compartment());
  const readOnlyCompartment = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const lastFragmentKeyRef = useRef(fragmentKey);

  onChangeRef.current = onChange;

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightSpecialChars(),
        history(),
        foldGutter(),
        drawSelection(),
        dropCursor(),
        EditorState.allowMultipleSelections.of(true),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        autocompletion(),
        rectangularSelection(),
        crosshairCursor(),
        highlightActiveLine(),
        highlightSelectionMatches(),
        keymap.of([
          indentWithTab,
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...searchKeymap,
          ...historyKeymap,
          ...foldKeymap,
          ...completionKeymap,
        ]),
        languageCompartment.current.of(getLanguageExtension(language)),
        themeCompartment.current.of(
          theme === "dark"
            ? [linearDarkTheme, syntaxHighlighting(linearDarkHighlight)]
            : [linearLightTheme, syntaxHighlighting(linearLightHighlight)],
        ),
        fontSizeCompartment.current.of(
          EditorView.theme({
            "&": { fontSize: `${fontSize}px` },
          }),
        ),
        readOnlyCompartment.current.of(EditorState.readOnly.of(readOnly)),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: container });
    viewRef.current = view;
    lastFragmentKeyRef.current = fragmentKey;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Recreate editor state cleanly only when switching to a different fragment tab/snippet
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fragmentKey]);

  // Sync external document updates for the same fragment (e.g., reset/import)
  useEffect(() => {
    const view = viewRef.current;
    if (!view || lastFragmentKeyRef.current !== fragmentKey) return;
    const currentDoc = view.state.doc.toString();
    if (currentDoc !== value) {
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: value },
      });
    }
  }, [value, fragmentKey]);

  // Reconfigure syntax language without losing cursor or history
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: languageCompartment.current.reconfigure(getLanguageExtension(language)),
    });
  }, [language]);

  // Reconfigure Light/Dark theme without losing cursor or history
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartment.current.reconfigure(
        theme === "dark"
          ? [linearDarkTheme, syntaxHighlighting(linearDarkHighlight)]
          : [linearLightTheme, syntaxHighlighting(linearLightHighlight)],
      ),
    });
  }, [theme]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: fontSizeCompartment.current.reconfigure(
        EditorView.theme({
          "&": { fontSize: `${fontSize}px` },
        }),
      ),
    });
  }, [fontSize]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: readOnlyCompartment.current.reconfigure(EditorState.readOnly.of(readOnly)),
    });
  }, [readOnly]);

  return <div ref={hostRef} className="w-full h-full overflow-hidden" />;
}
