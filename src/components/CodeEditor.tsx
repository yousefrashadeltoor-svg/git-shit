"use client";

import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { markdown } from "@codemirror/lang-markdown";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import { StreamLanguage } from "@codemirror/language";
import { yaml } from "@codemirror/legacy-modes/mode/yaml";
import { shell } from "@codemirror/legacy-modes/mode/shell";
import { ruby } from "@codemirror/legacy-modes/mode/ruby";
import { c, cpp, java, csharp, kotlin, scala, objectiveC, dart } from "@codemirror/legacy-modes/mode/clike";
import { xml } from "@codemirror/legacy-modes/mode/xml";
import { toml } from "@codemirror/legacy-modes/mode/toml";
import { properties } from "@codemirror/legacy-modes/mode/properties";
import { dockerFile } from "@codemirror/legacy-modes/mode/dockerfile";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { fileMeta } from "@/lib/files";

export function langExtension(name: string) {
  const lang = fileMeta(name).lang;
  switch (lang) {
    case "javascript":
      return javascript();
    case "jsx":
      return javascript({ jsx: true });
    case "typescript":
      return javascript({ typescript: true });
    case "tsx":
      return javascript({ typescript: true, jsx: true });
    case "json":
      return json();
    case "html":
      return html();
    case "css":
    case "scss":
    case "less":
      return css();
    case "markdown":
      return markdown();
    case "python":
      return python();
    case "sql":
      return sql();
    case "yaml":
      return StreamLanguage.define(yaml);
    case "shell":
    case "powershell":
      return StreamLanguage.define(shell);
    case "ruby":
      return StreamLanguage.define(ruby);
    case "xml":
      return StreamLanguage.define(xml);
    case "toml":
    case "ini":
      return StreamLanguage.define(toml);
    case "dockerfile":
      return StreamLanguage.define(dockerFile);
    case "java":
      return StreamLanguage.define(java);
    case "kotlin":
      return StreamLanguage.define(kotlin);
    case "scala":
      return StreamLanguage.define(scala);
    case "cpp":
      return StreamLanguage.define(cpp);
    case "csharp":
      return StreamLanguage.define(csharp);
    case "objectivec":
      return StreamLanguage.define(objectiveC);
    case "dart":
      return StreamLanguage.define(dart);
    case "php":
    case "swift":
    case "go":
    case "rust":
    case "c":
      return StreamLanguage.define(c);
    default:
      return StreamLanguage.define(properties);
  }
}

export function CodeEditor({
  value,
  onChange,
  fileName,
  readOnly = false,
  height = "100%",
  fontSize = 13,
  tabSize = 2,
  wordWrap = false,
  dark = true,
  onCursor,
}: {
  onCursor?: (line: number, col: number) => void;
  value: string;
  onChange?: (v: string) => void;
  fileName: string;
  readOnly?: boolean;
  height?: string;
  fontSize?: number;
  tabSize?: number;
  wordWrap?: boolean;
  dark?: boolean;
}) {
  const extensions = useMemo(() => {
    const list: unknown[] = [
      langExtension(fileName),
      EditorState.tabSize.of(tabSize),
      EditorView.theme({ "&": { height: "100%" }, ".cm-scroller": { overflow: "auto" } }),
    ];
    if (wordWrap) list.push(EditorView.lineWrapping);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return list as any;
  }, [fileName, wordWrap, tabSize]);

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      readOnly={readOnly}
      height={height}
      theme={dark ? oneDark : undefined}
      extensions={extensions}
      basicSetup={{
        lineNumbers: true,
        foldGutter: true,
        highlightActiveLine: true,
        autocompletion: true,
        bracketMatching: true,
        closeBrackets: true,
        highlightSelectionMatches: true,
      }}
      style={{ fontSize, height }}
      indentWithTab
      onUpdate={(vu) => {
        if (!onCursor) return;
        const head = vu.state.selection.main.head;
        const line = vu.state.doc.lineAt(head);
        onCursor(line.number, head - line.from + 1);
      }}
    />
  );
}
