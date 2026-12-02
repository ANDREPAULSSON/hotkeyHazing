// Shortcut data for several IDEs, built from each IDE's own defaults:
//  - VS Code: code.visualstudio.com/docs/reference/default-keybindings + the official keyboard-shortcut PDFs
//  - JetBrains IDEs (IntelliJ, Rider, WebStorm, PyCharm, …): the IntelliJ platform's bundled keymaps
//  - Visual Studio: learn.microsoft.com 'Default keyboard shortcuts in Visual Studio'
//  - Sublime Text: Default (OSX).sublime-keymap / Default (Windows).sublime-keymap
//  - Vim: stock Vim normal-mode commands from Vim 9.1's :help index (sequences like "d d", no plugins)
// Only bindings found in those sources are included; an action missing from a keymap isn't shown for it.
//
// keys per keymap: "cmd+shift+p" one shortcut · "cmd+k cmd+i" a chord · ["a","b"] alternatives (first = primary)
// Modifiers: ctrl, alt (⌥ Option), shift, cmd. Symbol keys mean the key at that position on a US keyboard.

window.ACTIONS = [
 {
  "id": "goto-file",
  "cat": "Navigation",
  "action": "Go to File"
 },
 {
  "id": "find-action",
  "cat": "Navigation",
  "action": "Command Palette / Find Action"
 },
 {
  "id": "goto-symbol",
  "cat": "Navigation",
  "action": "Go to Symbol in Project"
 },
 {
  "id": "file-struct",
  "cat": "Navigation",
  "action": "Go to Symbol in File"
 },
 {
  "id": "goto-line",
  "cat": "Navigation",
  "action": "Go to Line"
 },
 {
  "id": "goto-decl",
  "cat": "Navigation",
  "action": "Go to Definition"
 },
 {
  "id": "quick-def",
  "cat": "Navigation",
  "action": "Peek Definition"
 },
 {
  "id": "goto-impl",
  "cat": "Navigation",
  "action": "Go to Implementation"
 },
 {
  "id": "find-usages",
  "cat": "Navigation",
  "action": "Find All References"
 },
 {
  "id": "back",
  "cat": "Navigation",
  "action": "Navigate Back"
 },
 {
  "id": "forward",
  "cat": "Navigation",
  "action": "Navigate Forward"
 },
 {
  "id": "recent-files",
  "cat": "Navigation",
  "action": "Recent Files"
 },
 {
  "id": "next-error",
  "cat": "Navigation",
  "action": "Next Error"
 },
 {
  "id": "prev-error",
  "cat": "Navigation",
  "action": "Previous Error"
 },
 {
  "id": "match-brace",
  "cat": "Navigation",
  "action": "Jump to Matching Bracket"
 },
 {
  "id": "line-comment",
  "cat": "Editing",
  "action": "Toggle Line Comment"
 },
 {
  "id": "block-comment",
  "cat": "Editing",
  "action": "Toggle Block Comment"
 },
 {
  "id": "duplicate",
  "cat": "Editing",
  "action": "Duplicate Line"
 },
 {
  "id": "move-down",
  "cat": "Editing",
  "action": "Move Line Down"
 },
 {
  "id": "move-up",
  "cat": "Editing",
  "action": "Move Line Up"
 },
 {
  "id": "delete-line",
  "cat": "Editing",
  "action": "Delete Line"
 },
 {
  "id": "new-line",
  "cat": "Editing",
  "action": "Insert Line Below"
 },
 {
  "id": "new-line-before",
  "cat": "Editing",
  "action": "Insert Line Above"
 },
 {
  "id": "reformat",
  "cat": "Editing",
  "action": "Format Document"
 },
 {
  "id": "completion",
  "cat": "Editing",
  "action": "Trigger Autocomplete"
 },
 {
  "id": "param-info",
  "cat": "Editing",
  "action": "Parameter Hints"
 },
 {
  "id": "quick-doc",
  "cat": "Editing",
  "action": "Show Documentation"
 },
 {
  "id": "next-occ",
  "cat": "Selection",
  "action": "Select Next Occurrence"
 },
 {
  "id": "all-occ",
  "cat": "Selection",
  "action": "Select All Occurrences"
 },
 {
  "id": "caret-above",
  "cat": "Selection",
  "action": "Add Cursor Above"
 },
 {
  "id": "caret-below",
  "cat": "Selection",
  "action": "Add Cursor Below"
 },
 {
  "id": "extend-sel",
  "cat": "Selection",
  "action": "Expand Selection"
 },
 {
  "id": "shrink-sel",
  "cat": "Selection",
  "action": "Shrink Selection"
 },
 {
  "id": "line-sel",
  "cat": "Selection",
  "action": "Select Line"
 },
 {
  "id": "context-act",
  "cat": "Refactoring",
  "action": "Quick Fix / Context Actions"
 },
 {
  "id": "rename",
  "cat": "Refactoring",
  "action": "Rename Symbol"
 },
 {
  "id": "refactor-this",
  "cat": "Refactoring",
  "action": "Refactor…"
 },
 {
  "id": "find",
  "cat": "Search",
  "action": "Find"
 },
 {
  "id": "replace",
  "cat": "Search",
  "action": "Replace"
 },
 {
  "id": "find-files",
  "cat": "Search",
  "action": "Find in Files"
 },
 {
  "id": "replace-files",
  "cat": "Search",
  "action": "Replace in Files"
 },
 {
  "id": "collapse",
  "cat": "Folding",
  "action": "Fold"
 },
 {
  "id": "expand",
  "cat": "Folding",
  "action": "Unfold"
 },
 {
  "id": "collapse-all",
  "cat": "Folding",
  "action": "Fold All"
 },
 {
  "id": "expand-all",
  "cat": "Folding",
  "action": "Unfold All"
 },
 {
  "id": "hide-side",
  "cat": "Windows",
  "action": "Toggle Sidebar"
 },
 {
  "id": "tw-explorer",
  "cat": "Windows",
  "action": "Show Explorer / Project"
 },
 {
  "id": "tw-terminal",
  "cat": "Windows",
  "action": "Toggle Terminal"
 },
 {
  "id": "tw-commit",
  "cat": "Windows",
  "action": "Source Control / Commit"
 },
 {
  "id": "tw-problems",
  "cat": "Windows",
  "action": "Show Problems / Error List"
 },
 {
  "id": "close-tab",
  "cat": "Windows",
  "action": "Close Tab"
 },
 {
  "id": "reopen-tab",
  "cat": "Windows",
  "action": "Reopen Closed Tab"
 },
 {
  "id": "split-right",
  "cat": "Windows",
  "action": "Split Editor"
 },
 {
  "id": "save-all",
  "cat": "Windows",
  "action": "Save All"
 },
 {
  "id": "settings",
  "cat": "Windows",
  "action": "Open Settings"
 },
 {
  "id": "debug",
  "cat": "Run & Debug",
  "action": "Start Debugging"
 },
 {
  "id": "run",
  "cat": "Run & Debug",
  "action": "Run Without Debugging"
 },
 {
  "id": "resume",
  "cat": "Run & Debug",
  "action": "Continue"
 },
 {
  "id": "stop",
  "cat": "Run & Debug",
  "action": "Stop Debugging"
 },
 {
  "id": "breakpoint",
  "cat": "Run & Debug",
  "action": "Toggle Breakpoint"
 },
 {
  "id": "step-over",
  "cat": "Run & Debug",
  "action": "Step Over"
 },
 {
  "id": "step-into",
  "cat": "Run & Debug",
  "action": "Step Into"
 },
 {
  "id": "step-out",
  "cat": "Run & Debug",
  "action": "Step Out"
 },
 {
  "id": "build",
  "cat": "Run & Debug",
  "action": "Build"
 }
];

window.KEYMAPS = [
 {
  "id": "vscode-mac",
  "ide": "VS Code",
  "os": "mac",
  "name": "VS Code · macOS",
  "src": "code.visualstudio.com default keybindings",
  "keys": {
   "goto-file": "cmd+p",
   "find-action": [
    "shift+cmd+p",
    "f1"
   ],
   "goto-symbol": "cmd+t",
   "file-struct": "shift+cmd+o",
   "goto-line": "ctrl+g",
   "goto-decl": "f12",
   "quick-def": "alt+f12",
   "find-usages": "shift+f12",
   "back": "ctrl+-",
   "forward": "ctrl+shift+-",
   "next-error": "f8",
   "prev-error": "shift+f8",
   "match-brace": "shift+cmd+\\",
   "line-comment": "cmd+/",
   "block-comment": "alt+shift+a",
   "duplicate": "alt+shift+down",
   "move-down": "alt+down",
   "move-up": "alt+up",
   "delete-line": "shift+cmd+k",
   "new-line": "cmd+enter",
   "new-line-before": "shift+cmd+enter",
   "reformat": "alt+shift+f",
   "completion": "ctrl+space",
   "param-info": "shift+cmd+space",
   "quick-doc": "cmd+k cmd+i",
   "next-occ": "cmd+d",
   "all-occ": "shift+cmd+l",
   "caret-above": "alt+cmd+up",
   "caret-below": "alt+cmd+down",
   "extend-sel": "ctrl+shift+cmd+right",
   "shrink-sel": "ctrl+shift+cmd+left",
   "line-sel": "cmd+l",
   "context-act": "cmd+.",
   "rename": "f2",
   "find": "cmd+f",
   "replace": "alt+cmd+f",
   "find-files": "shift+cmd+f",
   "replace-files": "shift+cmd+h",
   "collapse": "alt+cmd+[",
   "expand": "alt+cmd+]",
   "collapse-all": "cmd+k cmd+0",
   "expand-all": "cmd+k cmd+j",
   "hide-side": "cmd+b",
   "tw-explorer": "shift+cmd+e",
   "tw-terminal": "ctrl+`",
   "tw-commit": "ctrl+shift+g",
   "tw-problems": "shift+cmd+m",
   "close-tab": "cmd+w",
   "reopen-tab": "shift+cmd+t",
   "split-right": "cmd+\\",
   "save-all": "alt+cmd+s",
   "settings": "cmd+,",
   "debug": "f5",
   "run": "ctrl+f5",
   "resume": "f5",
   "stop": "shift+f5",
   "breakpoint": "f9",
   "step-over": "f10",
   "step-into": "f11",
   "step-out": "shift+f11",
   "build": "shift+cmd+b"
  }
 },
 {
  "id": "vscode-win",
  "ide": "VS Code",
  "os": "win",
  "name": "VS Code · Windows/Linux",
  "src": "code.visualstudio.com default keybindings",
  "keys": {
   "goto-file": "ctrl+p",
   "find-action": [
    "ctrl+shift+p",
    "f1"
   ],
   "goto-symbol": "ctrl+t",
   "file-struct": "ctrl+shift+o",
   "goto-line": "ctrl+g",
   "goto-decl": "f12",
   "quick-def": "alt+f12",
   "find-usages": "shift+f12",
   "back": "alt+left",
   "forward": "alt+right",
   "next-error": "f8",
   "prev-error": "shift+f8",
   "match-brace": "ctrl+shift+\\",
   "line-comment": "ctrl+/",
   "block-comment": "alt+shift+a",
   "duplicate": "alt+shift+down",
   "move-down": "alt+down",
   "move-up": "alt+up",
   "delete-line": "ctrl+shift+k",
   "new-line": "ctrl+enter",
   "new-line-before": "ctrl+shift+enter",
   "reformat": "alt+shift+f",
   "completion": "ctrl+space",
   "param-info": "ctrl+shift+space",
   "quick-doc": "ctrl+k ctrl+i",
   "next-occ": "ctrl+d",
   "all-occ": "ctrl+shift+l",
   "caret-above": "ctrl+alt+up",
   "caret-below": "ctrl+alt+down",
   "extend-sel": "alt+shift+right",
   "shrink-sel": "alt+shift+left",
   "line-sel": "ctrl+l",
   "context-act": "ctrl+.",
   "rename": "f2",
   "find": "ctrl+f",
   "replace": "ctrl+h",
   "find-files": "ctrl+shift+f",
   "replace-files": "ctrl+shift+h",
   "collapse": "ctrl+shift+[",
   "expand": "ctrl+shift+]",
   "collapse-all": "ctrl+k ctrl+0",
   "expand-all": "ctrl+k ctrl+j",
   "hide-side": "ctrl+b",
   "tw-explorer": "ctrl+shift+e",
   "tw-terminal": "ctrl+`",
   "tw-commit": "ctrl+shift+g",
   "tw-problems": "ctrl+shift+m",
   "close-tab": [
    "ctrl+f4",
    "ctrl+w"
   ],
   "reopen-tab": "ctrl+shift+t",
   "split-right": "ctrl+\\",
   "save-all": "ctrl+k s",
   "settings": "ctrl+,",
   "debug": "f5",
   "run": "ctrl+f5",
   "resume": "f5",
   "stop": "shift+f5",
   "breakpoint": "f9",
   "step-over": "f10",
   "step-into": "f11",
   "step-out": "shift+f11",
   "build": "ctrl+shift+b"
  }
 },
 {
  "id": "jetbrains-mac",
  "ide": "JetBrains",
  "os": "mac",
  "name": "JetBrains IDEs · macOS",
  "src": "IntelliJ platform keymap “macOS”",
  "keys": {
   "goto-file": "shift+cmd+o",
   "find-action": "shift+cmd+a",
   "goto-symbol": "alt+cmd+o",
   "file-struct": "cmd+f12",
   "goto-line": "cmd+l",
   "goto-decl": "cmd+b",
   "quick-def": [
    "alt+space",
    "cmd+y"
   ],
   "goto-impl": "alt+cmd+b",
   "find-usages": "alt+f7",
   "back": [
    "cmd+[",
    "alt+cmd+left"
   ],
   "forward": [
    "cmd+]",
    "alt+cmd+right"
   ],
   "recent-files": "cmd+e",
   "next-error": "f2",
   "prev-error": "shift+f2",
   "match-brace": "ctrl+m",
   "line-comment": "cmd+/",
   "block-comment": [
    "alt+cmd+/",
    "ctrl+shift+/",
    "shift+cmd+/"
   ],
   "duplicate": "cmd+d",
   "move-down": "alt+shift+down",
   "move-up": "alt+shift+up",
   "delete-line": "cmd+backspace",
   "new-line": "shift+enter",
   "new-line-before": "alt+cmd+enter",
   "reformat": "alt+cmd+l",
   "completion": "ctrl+space",
   "param-info": "cmd+p",
   "quick-doc": [
    "f1",
    "ctrl+j"
   ],
   "next-occ": "ctrl+g",
   "all-occ": "ctrl+cmd+g",
   "extend-sel": "alt+up",
   "shrink-sel": "alt+down",
   "context-act": "alt+enter",
   "rename": "shift+f6",
   "refactor-this": "ctrl+t",
   "find": "cmd+f",
   "replace": "cmd+r",
   "find-files": "shift+cmd+f",
   "replace-files": "shift+cmd+r",
   "collapse": "cmd+-",
   "expand": "cmd+=",
   "collapse-all": "shift+cmd+-",
   "expand-all": "shift+cmd+=",
   "tw-explorer": "cmd+1",
   "tw-terminal": "alt+f12",
   "tw-commit": "cmd+0",
   "tw-problems": "cmd+6",
   "close-tab": "cmd+w",
   "save-all": "cmd+s",
   "settings": "cmd+,",
   "debug": "ctrl+d",
   "run": "ctrl+r",
   "resume": [
    "alt+cmd+r",
    "f9"
   ],
   "stop": "cmd+f2",
   "breakpoint": "cmd+f8",
   "step-over": "f8",
   "step-into": "f7",
   "step-out": "shift+f8",
   "build": "cmd+f9"
  }
 },
 {
  "id": "jetbrains-win",
  "ide": "JetBrains",
  "os": "win",
  "name": "JetBrains IDEs · Windows/Linux",
  "src": "IntelliJ platform keymap “Windows”",
  "keys": {
   "goto-file": "ctrl+shift+n",
   "find-action": "ctrl+shift+a",
   "goto-symbol": "ctrl+alt+shift+n",
   "file-struct": "ctrl+f12",
   "goto-line": "ctrl+g",
   "goto-decl": "ctrl+b",
   "quick-def": "ctrl+shift+i",
   "goto-impl": "ctrl+alt+b",
   "find-usages": "alt+f7",
   "back": "ctrl+alt+left",
   "forward": "ctrl+alt+right",
   "recent-files": "ctrl+e",
   "next-error": "f2",
   "prev-error": "shift+f2",
   "match-brace": "ctrl+shift+m",
   "line-comment": "ctrl+/",
   "block-comment": "ctrl+shift+/",
   "duplicate": "ctrl+d",
   "move-down": "alt+shift+down",
   "move-up": "alt+shift+up",
   "delete-line": "ctrl+y",
   "new-line": "shift+enter",
   "new-line-before": "ctrl+alt+enter",
   "reformat": "ctrl+alt+l",
   "completion": "ctrl+space",
   "param-info": "ctrl+p",
   "quick-doc": "ctrl+q",
   "next-occ": "alt+j",
   "all-occ": "ctrl+alt+shift+j",
   "extend-sel": "ctrl+w",
   "shrink-sel": "ctrl+shift+w",
   "context-act": "alt+enter",
   "rename": "shift+f6",
   "refactor-this": "ctrl+alt+shift+t",
   "find": [
    "ctrl+f",
    "alt+f3"
   ],
   "replace": "ctrl+r",
   "find-files": "ctrl+shift+f",
   "replace-files": "ctrl+shift+r",
   "collapse": "ctrl+-",
   "expand": "ctrl+=",
   "collapse-all": "ctrl+shift+-",
   "expand-all": "ctrl+shift+=",
   "tw-explorer": "alt+1",
   "tw-terminal": "alt+f12",
   "tw-commit": "alt+0",
   "tw-problems": "alt+6",
   "close-tab": "ctrl+f4",
   "save-all": "ctrl+s",
   "settings": "ctrl+alt+s",
   "debug": "shift+f9",
   "run": "shift+f10",
   "resume": "f9",
   "stop": "ctrl+f2",
   "breakpoint": "ctrl+f8",
   "step-over": "f8",
   "step-into": "f7",
   "step-out": "shift+f8",
   "build": "ctrl+f9"
  }
 },
 {
  "id": "vs-win",
  "ide": "Visual Studio",
  "os": "win",
  "name": "Visual Studio · Windows",
  "src": "learn.microsoft.com default keyboard shortcuts",
  "keys": {
   "goto-file": [
    "ctrl+,",
    "ctrl+t"
   ],
   "find-action": "ctrl+q",
   "file-struct": [
    "alt+\\",
    "ctrl+1 ctrl+m"
   ],
   "goto-line": "ctrl+g",
   "goto-decl": "f12",
   "quick-def": "alt+f12",
   "find-usages": "shift+f12",
   "back": [
    "ctrl+-",
    "alt+left"
   ],
   "forward": [
    "ctrl+shift+-",
    "alt+right"
   ],
   "next-error": "ctrl+shift+f12",
   "prev-error": "shift+f8",
   "match-brace": "ctrl+]",
   "line-comment": [
    "ctrl+/",
    "ctrl+k ctrl+/"
   ],
   "duplicate": "ctrl+d",
   "move-down": "alt+down",
   "move-up": "alt+up",
   "delete-line": "ctrl+shift+l",
   "new-line": "ctrl+shift+enter",
   "new-line-before": "ctrl+enter",
   "reformat": "ctrl+k ctrl+d",
   "completion": [
    "ctrl+space",
    "ctrl+j"
   ],
   "param-info": "ctrl+shift+space",
   "quick-doc": "ctrl+k ctrl+i",
   "next-occ": "alt+shift+.",
   "all-occ": "alt+shift+;",
   "extend-sel": "alt+shift+=",
   "shrink-sel": "alt+shift+-",
   "context-act": [
    "ctrl+.",
    "alt+shift+f10"
   ],
   "rename": "ctrl+r ctrl+r",
   "find": "ctrl+f",
   "replace": "ctrl+h",
   "find-files": "ctrl+shift+f",
   "replace-files": "ctrl+shift+h",
   "collapse": "ctrl+m ctrl+m",
   "collapse-all": "ctrl+m ctrl+a",
   "expand-all": "ctrl+m ctrl+x",
   "tw-explorer": "ctrl+alt+l",
   "tw-commit": "ctrl+0 ctrl+g",
   "tw-problems": "ctrl+\\ ctrl+e",
   "close-tab": [
    "ctrl+f4",
    "ctrl+w"
   ],
   "save-all": "ctrl+shift+s",
   "debug": "f5",
   "run": "ctrl+f5",
   "stop": "shift+f5",
   "breakpoint": "f9",
   "step-over": "f10",
   "step-into": "f11",
   "step-out": "shift+f11",
   "build": "ctrl+shift+b"
  }
 },
 {
  "id": "sublime-mac",
  "ide": "Sublime Text",
  "os": "mac",
  "name": "Sublime Text · macOS",
  "src": "Sublime Text Default (OSX).sublime-keymap",
  "keys": {
   "goto-file": [
    "cmd+t",
    "cmd+p"
   ],
   "find-action": "shift+cmd+p",
   "goto-symbol": "shift+cmd+r",
   "file-struct": "cmd+r",
   "goto-line": "ctrl+g",
   "goto-decl": [
    "f12",
    "cmd+f12",
    "alt+cmd+down"
   ],
   "find-usages": [
    "shift+f12",
    "shift+cmd+f12",
    "alt+shift+cmd+down"
   ],
   "back": "ctrl+-",
   "forward": "ctrl+shift+-",
   "next-error": "f4",
   "prev-error": "shift+f4",
   "match-brace": "ctrl+m",
   "line-comment": "cmd+/",
   "block-comment": "alt+cmd+/",
   "duplicate": "shift+cmd+d",
   "move-down": "ctrl+cmd+down",
   "move-up": "ctrl+cmd+up",
   "delete-line": "ctrl+shift+k",
   "new-line": "cmd+enter",
   "new-line-before": "shift+cmd+enter",
   "completion": "ctrl+space",
   "next-occ": "cmd+d",
   "all-occ": "ctrl+cmd+g",
   "caret-above": "ctrl+shift+up",
   "caret-below": "ctrl+shift+down",
   "extend-sel": "shift+cmd+space",
   "line-sel": "cmd+l",
   "find": "cmd+f",
   "replace": "alt+cmd+f",
   "find-files": "shift+cmd+f",
   "collapse": "alt+cmd+[",
   "expand": "alt+cmd+]",
   "collapse-all": "cmd+k cmd+1",
   "expand-all": [
    "cmd+k cmd+0",
    "cmd+k cmd+j"
   ],
   "hide-side": "cmd+k cmd+b",
   "close-tab": "cmd+w",
   "reopen-tab": "shift+cmd+t",
   "split-right": "alt+cmd+2",
   "save-all": "alt+cmd+s",
   "build": [
    "f7",
    "cmd+b"
   ]
  }
 },
 {
  "id": "vim",
  "ide": "Vim",
  "os": "any",
  "name": "Vim · any OS (normal mode)",
  "src": "Vim 9.1 :help index.txt",
  "keys": {
   "goto-decl": "g d",
   "back": "ctrl+o",
   "forward": "ctrl+i",
   "match-brace": "shift+5",
   "duplicate": "y y p",
   "delete-line": "d d",
   "new-line": "o",
   "new-line-before": "shift+o",
   "reformat": "g g = shift+g",
   "quick-doc": "shift+k",
   "line-sel": "shift+v",
   "find": "/",
   "collapse": "z c",
   "expand": "z o",
   "collapse-all": "z shift+m",
   "expand-all": "z shift+r",
   "split-right": "ctrl+w v",
   "close-tab": "ctrl+w c"
  }
 },
 {
  "id": "sublime-win",
  "ide": "Sublime Text",
  "os": "win",
  "name": "Sublime Text · Windows/Linux",
  "src": "Sublime Text Default (Windows).sublime-keymap",
  "keys": {
   "goto-file": "ctrl+p",
   "find-action": "ctrl+shift+p",
   "goto-symbol": "ctrl+shift+r",
   "file-struct": "ctrl+r",
   "goto-line": "ctrl+g",
   "goto-decl": [
    "f12",
    "ctrl+f12"
   ],
   "find-usages": [
    "shift+f12",
    "ctrl+shift+f12"
   ],
   "back": "alt+-",
   "forward": "alt+shift+-",
   "next-error": "f4",
   "prev-error": "shift+f4",
   "match-brace": "ctrl+m",
   "line-comment": "ctrl+/",
   "block-comment": "ctrl+shift+/",
   "duplicate": "ctrl+shift+d",
   "move-down": "ctrl+shift+down",
   "move-up": "ctrl+shift+up",
   "delete-line": "ctrl+shift+k",
   "new-line": "ctrl+enter",
   "new-line-before": "ctrl+shift+enter",
   "completion": "ctrl+space",
   "next-occ": "ctrl+d",
   "all-occ": "alt+f3",
   "caret-above": "ctrl+alt+up",
   "caret-below": "ctrl+alt+down",
   "extend-sel": "ctrl+shift+space",
   "line-sel": "ctrl+l",
   "find": "ctrl+f",
   "replace": "ctrl+h",
   "find-files": "ctrl+shift+f",
   "collapse": "ctrl+shift+[",
   "expand": "ctrl+shift+]",
   "collapse-all": "ctrl+k ctrl+1",
   "expand-all": [
    "ctrl+k ctrl+0",
    "ctrl+k ctrl+j"
   ],
   "hide-side": "ctrl+k ctrl+b",
   "close-tab": "ctrl+w",
   "reopen-tab": "ctrl+shift+t",
   "split-right": "alt+shift+2",
   "build": [
    "f7",
    "ctrl+b"
   ]
  }
 }
];

window.LAYOUTS = [
 {
  "id": "us",
  "name": "English (US) · QWERTY",
  "letters": {},
  "legend": {}
 },
 {
  "id": "uk",
  "name": "English (UK) · QWERTY",
  "letters": {},
  "legend": {
   "\\": "#",
   "`": "`"
  }
 },
 {
  "id": "de",
  "name": "German · QWERTZ",
  "letters": {
   "KeyY": "z",
   "KeyZ": "y"
  },
  "legend": {
   "/": "-",
   "\\": "#",
   "[": "ü",
   "]": "+",
   ";": "ö",
   "'": "ä",
   "-": "ß",
   "=": "´",
   "`": "^"
  }
 },
 {
  "id": "fr",
  "name": "French · AZERTY",
  "letters": {
   "KeyQ": "a",
   "KeyA": "q",
   "KeyW": "z",
   "KeyZ": "w",
   "Semicolon": "m",
   "KeyM": ","
  },
  "legend": {
   "/": "!",
   "\\": "*",
   "[": "^",
   "]": "$",
   "'": "ù",
   ",": ";",
   ".": ":",
   "-": ")",
   "=": "=",
   "`": "²"
  }
 },
 {
  "id": "nordic",
  "name": "Nordic (SE/FI/NO/DK) · QWERTY",
  "letters": {},
  "legend": {
   "/": "-",
   "\\": "'",
   "[": "å",
   "]": "¨",
   ";": "ö",
   "'": "ä",
   "-": "+",
   "=": "´",
   "`": "§"
  }
 },
 {
  "id": "es",
  "name": "Spanish · QWERTY",
  "letters": {},
  "legend": {
   "/": "-",
   "\\": "ç",
   "[": "`",
   "]": "+",
   ";": "ñ",
   "'": "´",
   "-": "'",
   "=": "¡",
   "`": "º"
  }
 }
];

// Shortcuts the browser/OS grabs before the page sees them (by the OS you're actually on)
window.RESERVED_BY_OS = {"mac": ["cmd+w", "cmd+t", "cmd+n", "cmd+q", "cmd+h", "cmd+m", "cmd+shift+t", "cmd+shift+n", "cmd+shift+w", "ctrl+space", "cmd+space", "cmd+tab", "f11", "ctrl+up", "ctrl+down", "ctrl+left", "ctrl+right"], "win": ["ctrl+w", "ctrl+t", "ctrl+n", "ctrl+shift+t", "ctrl+shift+n", "ctrl+shift+w", "ctrl+tab", "ctrl+shift+tab", "ctrl+f4", "alt+f4", "alt+left", "alt+right", "f11", "alt+tab"]};
