/**
 * New machine setup catalog — edit items here.
 * Each item: id (unique), name, url (install/download page), optional note.
 */
window.SETUP_CATALOG = {
  version: 1,
  categories: [
    {
      id: "apps",
      title: "Apps",
      description: "Desktop tools you’ll use daily.",
      items: [
        { id: "slack", name: "Slack", url: "https://slack.com/downloads/mac" },
        { id: "chrome", name: "Google Chrome", url: "https://www.google.com/chrome/" },
        { id: "cursor", name: "Cursor", url: "https://cursor.com" },
        { id: "postman", name: "Postman", url: "https://www.postman.com/downloads/" },
        { id: "notion", name: "Notion", url: "https://www.notion.so/desktop" },
        { id: "docker", name: "Docker Desktop", url: "https://www.docker.com/products/docker-desktop/" },
        { id: "termius", name: "Termius", url: "https://termius.com" },
        { id: "tableplus", name: "TablePlus", url: "https://tableplus.com" },
        { id: "dbngin", name: "DBngin", url: "https://dbngin.com" },
        { id: "numbers", name: "Numbers", url: "https://www.apple.com/numbers/", note: "Apple spreadsheet" },
        { id: "android-studio", name: "Android Studio", url: "https://developer.android.com/studio" },
        { id: "xcode", name: "Xcode", url: "https://developer.apple.com/xcode/", note: "Mac App Store" },
      ],
    },
    {
      id: "vscode",
      title: "VS Code / Cursor extensions",
      description: "Editor extensions worth installing.",
      items: [
        { id: "ext-prettier", name: "Prettier", url: "https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode" },
        { id: "ext-eslint", name: "ESLint", url: "https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint" },
        { id: "ext-tailwind", name: "Tailwind CSS IntelliSense", url: "https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss" },
        { id: "ext-spell", name: "Code Spell Checker", url: "https://marketplace.visualstudio.com/items?itemName=streetsidesoftware.code-spell-checker" },
        { id: "ext-copilot", name: "GitHub Copilot", url: "https://marketplace.visualstudio.com/items?itemName=GitHub.copilot" },
        { id: "ext-gitlens", name: "GitLens", url: "https://marketplace.visualstudio.com/items?itemName=eamodio.gitlens" },
        { id: "ext-live-server", name: "Live Server", url: "https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer" },
        { id: "ext-markdown", name: "Markdown All in One", url: "https://marketplace.visualstudio.com/items?itemName=yzhang.markdown-all-in-one" },
        { id: "ext-python", name: "Python", url: "https://marketplace.visualstudio.com/items?itemName=ms-python.python" },
        { id: "ext-auto-close", name: "Auto Close Tag", url: "https://marketplace.visualstudio.com/items?itemName=formulahendry.auto-close-tag" },
        { id: "ext-auto-rename", name: "Auto Rename Tag", url: "https://marketplace.visualstudio.com/items?itemName=formulahendry.auto-rename-tag" },
        { id: "ext-es7", name: "ES7+ React/Redux snippets", url: "https://marketplace.visualstudio.com/items?itemName=dsznajder.es7-react-js-snippets" },
      ],
    },
    {
      id: "cli",
      title: "CLI & runtimes",
      description: "Languages and package managers.",
      items: [
        { id: "homebrew", name: "Homebrew", url: "https://brew.sh" },
        { id: "node", name: "Node.js (nvm or fnm)", url: "https://github.com/Schniz/fnm", note: "Or nvm" },
        { id: "python", name: "Python 3", url: "https://www.python.org/downloads/" },
        { id: "java", name: "JDK", url: "https://adoptium.net/" },
        { id: "git", name: "Git config & SSH keys", url: "https://docs.github.com/en/authentication/connecting-to-github-with-ssh", note: "Keys + user.name/email" },
      ],
    },
  ],
};
