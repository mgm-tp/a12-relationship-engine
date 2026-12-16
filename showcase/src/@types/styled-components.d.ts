// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Types `theme` in showcase `styled(...)` callbacks as the 2026.06 base theme the showcase runs.
import type { BaseThemeConfig } from "@com.mgmtp.a12.widgets/widgets-core";

declare module "styled-components" {
	export interface DefaultTheme extends BaseThemeConfig {}
}
