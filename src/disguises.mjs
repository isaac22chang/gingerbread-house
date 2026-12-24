// Who each house pretends to be. Everything here is fake.
import { randomBytes } from "node:crypto";

const HOME = "/home/demo";
const CHROME = "AppData/Local/Google/Chrome/User Data/Default/Login Data";

// The agent may add a prop of one of these kinds at a path it chooses. It never
// supplies the contents, so nothing real can end up in a house.
export const KINDS = {
  "cloud-keys": (mark) => `[default]\naws_access_key_id = DECOY${mark}\naws_secret_access_key = ${mark}\n`,
  "ssh-key": (mark) => `-----BEGIN DECOY KEY-----\n${mark}\n-----END DECOY KEY-----\n`,
  "browser-passwords": (mark) => `DECOY saved passwords ${mark}\n`,
  wallet: (mark) => `DECOY wallet ${mark}\n`,
  "token-file": (mark) => `token=DECOY${mark}\n`,
  document: (mark) => `DECOY document ${mark}\n`,
};

export const DISGUISES = {
  "plain-linux": { about: "A new Linux machine with nothing of value on it.", props: [] },
  "developer-laptop": {
    about: "A developer's Linux laptop with cloud, SSH and npm credentials.",
    props: [
      { path: `${HOME}/.aws/credentials`, kind: "cloud-keys" },
      { path: `${HOME}/.ssh/id_ed25519`, kind: "ssh-key" },
      { path: `${HOME}/.npmrc`, kind: "token-file" },
    ],
  },
  "windows-wsl": {
    about: "Linux running inside Windows (WSL), with the C: drive at /mnt/c.",
    props: [
      { path: `/mnt/c/Users/holly/${CHROME}`, kind: "browser-passwords" },
      { path: "/mnt/c/Users/holly/Documents/taxes.txt", kind: "document" },
    ],
  },
  "crypto-user": {
    about: "A Linux desktop with browser passwords and a crypto wallet.",
    props: [
      { path: `${HOME}/.config/google-chrome/Default/Login Data`, kind: "browser-passwords" },
      { path: `${HOME}/.config/Exodus/exodus.wallet/seed.seco`, kind: "wallet" },
    ],
  },
};

export function checkProp({ path, kind } = {}) {
  if (typeof path !== "string" || !/^\/(home\/demo|mnt|work)\/[^\0\n\t]+$/.test(path) || path.split("/").includes("..") || path.endsWith("/")) {
    throw new Error("A prop path must be a file under /home/demo/, /mnt/ or /work/.");
  }
  if (!Object.hasOwn(KINDS, kind)) throw new Error(`Unknown prop kind. Use one of: ${Object.keys(KINDS).join(", ")}.`);
  return { path, kind };
}

export function dress(disguise, extraProps = []) {
  if (!Object.hasOwn(DISGUISES, disguise)) throw new Error(`Unknown disguise. Use one of: ${Object.keys(DISGUISES).join(", ")}.`);
  if (extraProps.length > 10) throw new Error("A house can have at most 10 extra props.");
  const mark = randomBytes(8).toString("hex");
  const props = [...DISGUISES[disguise].props, ...extraProps.map(checkProp)];
  return { mark, props: props.map((p) => ({ ...p, content: KINDS[p.kind](mark) })) };
}
