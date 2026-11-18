# Glossary

One row per term, added in the session that defines it. Keep rows sorted
alphabetically by term. "Defined in section" is the section that teaches the term.

| Term | Defined in section | One-line definition |
| --- | --- | --- |
| component (function component) | 2.1.2 | A function that takes one props object and returns React elements describing UI; its name starts with a capital letter. |
| React element | 2.1.2 | A plain, immutable object ({ type, props, key }) describing one piece of UI; created by createElement or JSX. |
| JSX | 2.1.3 | A syntax extension to JavaScript for writing React elements as tags; compiled to function calls before it runs. |
| JSX transform | 2.1.3 | The compile step that rewrites JSX tags into calls; the automatic runtime calls jsx() from react/jsx-runtime (tsconfig "jsx": "react-jsx"). |
| JSX escaping of text | 2.1.3 | React renders embedded strings as text, replacing characters such as < > and " with entities in children and attribute values. |
