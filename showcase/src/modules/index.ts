// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DynamicConfiguration } from "@com.mgmtp.a12.client/client-core";

import type { ViewNGComponents, RelationshipEngineArch } from "../viewNGComponents.js";

import { createCRUDModule } from "./data_handling/crud/crud.js";
import { MainMenuModule } from "./main-menu.js";
import { createOverviewModule } from "./overview/index.js";
import { createCustomizationExamplesModule } from "./relationships/customization/index.js";
import { createFormModule } from "./relationships/form/index.js";
import { createSimpleCDMModule } from "./relationships/simpleCDM/index.js";
import { createStandaloneModule } from "./relationships/standalone/index.js";
import { createTeamMemberCDMModule } from "./relationships/teamMemberCDM/index.js";
import { ShowcaseConfigModule } from "./showcase-module.js";

/**
 * All {@link DynamicConfiguration}s of the showcase application. `ShowcaseConfigModule` contributes
 * the region tree, `MainMenuModule` the menu tree; the remaining modules contribute the flows that
 * render the scenes. The flows are parameterized by the view set so the legacy and composable
 * entries can render with their respective Relationship Engine architectures.
 */
export function createModules(views: ViewNGComponents, arch: RelationshipEngineArch): DynamicConfiguration[] {
	const modules = [
		ShowcaseConfigModule,
		MainMenuModule,
		createOverviewModule(views),
		createFormModule(views, arch),
		createStandaloneModule(views, arch),
		createSimpleCDMModule(views, arch),
		createTeamMemberCDMModule(views, arch),
		createCRUDModule(views)
	];

	return arch === "new" ? [...modules, createCustomizationExamplesModule(views)] : modules;
}
