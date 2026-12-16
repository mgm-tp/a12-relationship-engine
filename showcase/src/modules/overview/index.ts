// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DynamicConfiguration } from "@com.mgmtp.a12.client/client-core";

import type { ViewNGComponents } from "../../viewNGComponents.js";

/**
 * The Bundle overview flows. The former custom main menu did not expose these entries, so this
 * module contributes flows only; the scenes remain reachable via deep link.
 */
export function createOverviewModule({ OverviewCRUD }: ViewNGComponents): DynamicConfiguration {
	return {
		id: "Overview",
		flows: [
			{
				name: "OverviewFlow",
				scenes: [
					{
						name: "Bundle-overview",
						matches: (d) => d.model === "BundleDM" && d.infinite === "false" && !d.instance,
						sceneChange: {
							onEnter: [
								{ type: "DYNAMIC_CLEAR_REGION", region: "/CONTENT" },
								{
									type: "DYNAMIC_ADD_VIEW",
									region: "/CONTENT",
									component: OverviewCRUD,
									models: [{ modelType: "overview", name: "BundleOM" }]
								}
							]
						}
					},
					{
						name: "Infinite-Bundle-overview",
						matches: (d) => d.model === "BundleDM" && d.infinite === "true" && !d.instance,
						sceneChange: {
							onEnter: [
								{ type: "DYNAMIC_CLEAR_REGION", region: "/CONTENT" },
								{
									type: "DYNAMIC_ADD_VIEW",
									region: "/CONTENT",
									component: OverviewCRUD,
									models: [{ modelType: "overview", name: "InfiniteBundleOM" }]
								}
							]
						}
					}
				]
			}
		]
	};
}
