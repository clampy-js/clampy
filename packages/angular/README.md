# ngx-clampy

Angular directive that clamps an element's content with an ellipsis. It keeps the `[clampy]` directive, `clampyContent`, `clampyTruncationCharacter`, `clampyTruncationHTML`, `originalContent`, `isClamped`, and `ClampyModule` APIs and delegates truncation to [`@clampy-js/clampy`](https://github.com/clampy-js/clampy).

## Compatibility

Version 9.0.0 is a separate major release for Angular 22. It supports Angular `>=22.0.0 <23.0.0`, Node `>=24.15.0 <25`, and pnpm 10.8.1. The Angular peer range is intentionally narrowed from the Angular 8-era package; Angular 8–21 applications must migrate to Angular 22 before upgrading. This is a major-release migration requirement, not a patch-level compatibility claim.

## Installation

```sh
pnpm add @clampy-js/ngx-clampy
```

Import `ClampyModule` into the Angular module that uses the directive:

```ts
import { ClampyModule } from '@clampy-js/ngx-clampy';

@NgModule({
  imports: [ClampyModule]
})
export class FeatureModule {}
```

## Usage

```html
<p [clampy]="3"
   (originalContent)="saveOriginal($event)"
   (isClamped)="clamped = $event">
  Long content goes here.
</p>
```

The directive also accepts a CSS size (`px`/`em`) or `auto` as the clamp value.

### Opt into faster search or truncation reporting

```html
<p [clampy]="3"
   clampySearch="binary"
   [clampyReportDidClamp]="true"
   (isClamped)="clamped = $event">
  Long plain text goes here.
</p>
```

Use `clampySearch="binary"` for plain text whose height cannot increase as it gets shorter. The default is linear search. Set `[clampyReportDidClamp]="true"` to have the existing `isClamped` output use the core library's `didClamp` flag. Without it, `isClamped` keeps its original behavior. You can use either option independently.

See the repository maintainer guide for local development, APF builds, packed-consumer verification, and release safeguards.
