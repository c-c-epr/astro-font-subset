# astro-font-subset

## 0.6.0

### Minor Changes

- [`1d9fb4e`](https://github.com/c-c-epr/astro-font-subset/commit/1d9fb4ece7019bdbc8a06a07b3e4105665bb5f1c) [@c-c-epr](https://github.com/c-c-epr) - 改用內建的字頻表，移除有授權問題的 `@astro-font-subset/jf7000`

## 0.5.0

### Minor Changes

- [`869b46e`](https://github.com/c-c-epr/astro-font-subset/commit/869b46eb31a4e3bdd80f22a3d9f2a275e8bd0159) [@c-c-epr](https://github.com/c-c-epr) - move cache path from `.astro/font-subset` to `node_modules/.astro/font-subset`

### Patch Changes

- [`41dd17d`](https://github.com/c-c-epr/astro-font-subset/commit/41dd17d9a1106cbaae33dddb2636f1381f08111c) [@c-c-epr](https://github.com/c-c-epr) - add keywords

- [`ad787e1`](https://github.com/c-c-epr/astro-font-subset/commit/ad787e1284774c3785dfbd823706492edb3edeea) [@c-c-epr](https://github.com/c-c-epr) - add cache format and file integrity checks

## 0.4.4

### Patch Changes

- [`36b9797`](https://github.com/c-c-epr/astro-font-subset/commit/36b979739273b0baba873f70af39bee168f92563) [@c-c-epr](https://github.com/c-c-epr) - add @astrojs/starlight as optional peerDependencies

## 0.4.3

### Patch Changes

- [`d0737d6`](https://github.com/c-c-epr/astro-font-subset/commit/d0737d6a4e32a56f26be62ebce1d3d72afc2e06e) [@c-c-epr](https://github.com/c-c-epr) - Resolve font source paths through Astro and Vite, including TypeScript path aliases.

## 0.4.2

### Patch Changes

- [`d821d82`](https://github.com/c-c-epr/astro-font-subset/commit/d821d82a5b88e57e1a1c35e1551682248639c2a3) [@c-c-epr](https://github.com/c-c-epr) - Export the virtual stylesheet identifier for use in Starlight's `customCss`.

## 0.4.1

### Patch Changes

- [`6e05eff`](https://github.com/c-c-epr/astro-font-subset/commit/6e05eff92bfe009faaef3b68701504fe488bdc44) [@c-c-epr](https://github.com/c-c-epr) - Add focused unit coverage for font pack assignment, Unicode ranges, frequency coverage, and cache hashing.

- [`d5e611e`](https://github.com/c-c-epr/astro-font-subset/commit/d5e611e32b1f8178a5a70c54e321a6f79ddea438) [@c-c-epr](https://github.com/c-c-epr) - Escape font family and source URL values in generated CSS, and reject invalid CSS configuration values.
- Updated dependencies [[`fb5da63`](https://github.com/c-c-epr/astro-font-subset/commit/fb5da639262daf58da76d2d7c8f16082dea17e83)]:
  - @astro-font-subset/jf7000@0.1.3

## 0.4.0

### Minor Changes

- [`f746826`](https://github.com/c-c-epr/astro-font-subset/commit/f7468261d4bfdd9680e1e6371108242cdf4c55ca) [@c-c-epr](https://github.com/c-c-epr) - Remove the unsupported `fontIndex` variant option and consistently use face 0 for TTC and other font collections.

### Patch Changes

- [`7c9eb91`](https://github.com/c-c-epr/astro-font-subset/commit/7c9eb91e8a87863bab661536e5156f9b96daeec3) [@c-c-epr](https://github.com/c-c-epr) - Reject invalid `packSize` and `rarePackSize` values before font pack generation and add unit coverage for pack-size validation.
- Updated dependencies [[`b8708df`](https://github.com/c-c-epr/astro-font-subset/commit/b8708df01b45d7db6d15d7773e7f713f6b7afbab)]:
  - @astro-font-subset/jf7000@0.1.2

## 0.3.5

### Patch Changes

- Updated dependencies [[`d2b5ac3`](https://github.com/c-c-epr/astro-font-subset/commit/d2b5ac39eaf7d4280ce1210676b72e7243c1c6ed), [`2a905b2`](https://github.com/c-c-epr/astro-font-subset/commit/2a905b243282a0b60e9dc4faba843a4ce806bd15)]:
  - @astro-font-subset/jf7000@0.1.1

## 0.3.4

### Patch Changes

- [`fb33c4e`](https://github.com/c-c-epr/astro-font-subset/commit/fb33c4edb18e7e1ad30eb4f22c769e8c53f0a6fc) [@c-c-epr](https://github.com/c-c-epr) - use @astro-font-subset/jf7000 for defaultFreqyency
- Updated dependencies [[`fb33c4e`](https://github.com/c-c-epr/astro-font-subset/commit/fb33c4edb18e7e1ad30eb4f22c769e8c53f0a6fc)]:
  - @astro-font-subset/jf7000@0.1.0

## 0.3.3

### Patch Changes

- [`e983372`](https://github.com/c-c-epr/astro-font-subset/commit/e9833725096ff99bb76e3f0a009c5ee705af33ec) [@c-c-epr](https://github.com/c-c-epr) - Use typescript@v7
