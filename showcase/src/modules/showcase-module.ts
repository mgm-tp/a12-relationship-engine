// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	NullRegionLayoutNG,
	StackRegionLayoutNG,
	type DynamicConfiguration,
	MasterDetailRegionLayoutNG
} from "@com.mgmtp.a12.client/client-core";

import { ApplicationFrameLayoutNG } from "../views/application-frame-layout-ng.js";

/**
 * Contributes the application's region tree. Replaces the static region definition that
 * previously lived in the `appmodel.json` files.
 */
export const ShowcaseConfigModule: DynamicConfiguration = {
	id: "ShowcaseConfigModule",
	regions: [
		{
			name: "", // root region has no name
			layout: { component: ApplicationFrameLayoutNG },
			subRegions: [
				{
					name: "CONTENT",
					layout: MasterDetailRegionLayoutNG
				},
				{
					name: "SIDEBAR",
					layout: NullRegionLayoutNG
				},
				{
					name: "MODAL",
					layout: StackRegionLayoutNG
				}
			]
		}
	]
};
