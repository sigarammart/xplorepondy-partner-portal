import { useEffect, useRef } from "react";
import { Bold, Heading2, Italic, Link2, List, ListOrdered, Quote, RemoveFormatting, Underline } from "lucide-react";

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
};

export function RichTextDescription({ id, label, value, onChange, placeholder = "Write your description…", maxLength }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastValueRef = useRef(value);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || lastValueRef.current === value) return;
    if (editor.innerHTML !== value) editor.innerHTML = value;
    lastValueRef.current = value;
  }, [value]);

  function runCommand(command: string, commandValue?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    const next = editorRef.current?.innerHTML ?? "";
    lastValueRef.current = next;
    onChange(next);
  }

  function insertLink() {
    const raw = window.prompt("Enter the link URL (https://…)");
    if (!raw) return;
    const url = raw.trim();
    if (!/^https?:\\/\\//i.test(url)) {
      window.alert("Please enter a complete http:// or https:// URL.");
      return;
    }
    runCommand("createLink", url);
  }

  const tools = [
    { label: "Bold", icon: Bold, action: () => runCommand("bold") },
    { label: "Italic", icon: Italic, action: () => runCommand("italic") },
    { label: "Underline", icon: Underline, action: () => runCommand("underline") },
    { label: "Heading", icon: Heading2, action: () => runCommand("formatBlock", "<h3>") },
    { label: "Bulleted list", icon: List, action: () => runCommand("insertUnorderedList") },
    { label: "Numbered list", icon: ListOrdered, action: () => runCommand("insertOrderedList") },
    { label: "Quote", icon: Quote, action: () => runCommand("formatBlock", "<blockquote>") },
    { label: "Link", icon: Link2, action: insertLink },
    { label: "Clear formatting", icon: RemoveFormatting, action: () => runCommand("removeFormat") },
  ];

  const characterCount = value.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").length;

  return <div className="mt-1.5 overflow-hidden rounded-xl border border-border bg-background">
    <label htmlFor={id} className="sr-only">{label}</label>
    <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-2" role="toolbar" aria-label={`${label} formatting`}>
      {tools.map(({ label: toolLabel, icon: Icon, action }) => <button key={toolLabel} type="button" title={toolLabel} aria-label={toolLabel} onMouseDown={(event) => event.preventDefault()} onClick={action} className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Icon className="size-4" /></button>)}
    </div>
    <div id={id} ref={editorRef} contentEditable suppressContentEditableWarning role="textbox" aria-label={label} aria-multiline="true" data-placeholder={placeholder} onInput={(event) => {
      const editor = event.currentTarget;
      if (maxLength && editor.innerText.length > maxLength) {
        editor.innerText = editor.innerText.slice(0, maxLength);
      }
      const next = editor.innerHTML;
      lastValueRef.current = next;
      onChange(next);
    }} onBlur={(event) => {
      const next = event.currentTarget.innerHTML;
      lastValueRef.current = next;
      onChange(next);
    }} className="xp-rich-text-editor min-h-40 max-h-96 overflow-y-auto px-3 py-3 text-sm leading-6 text-foreground outline-none" />
    <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"><span>Use the toolbar to format your description.</span><span>{characterCount.toLocaleString()}{maxLength ? ` / ${maxLength.toLocaleString()}` : " characters"}</span></div>
  </div>;
}
