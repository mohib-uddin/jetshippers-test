// Allow importing CSS / CSS-module files (used by the web build via Metro).
declare module '*.css';
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
