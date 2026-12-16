// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DynamicConfiguration } from "@com.mgmtp.a12.client/client-core";

import type { ViewNGComponents, RelationshipEngineArch } from "../../../viewNGComponents.js";
import { formModelName } from "../formModelName.js";

const SECTION = "Relationships";
const FEATURE = "Standalone";

export function createStandaloneModule(
	{ ShowcaseOverview, RelationshipFormEngine }: ViewNGComponents,
	arch: RelationshipEngineArch
): DynamicConfiguration {
	return {
		id: "relationships.standalone",
		flows: [
			{
				name: "Relationship Product Standalone",
				scenes: [
					{
						name: "product-overview-standalone",
						matches: (d) => d.section === SECTION && d.feature === FEATURE && d.model === "Product" && !d.instance,
						sceneChange: {
							onEnter: [
								{ type: "DYNAMIC_CLEAR_REGION", region: "/CONTENT" },
								{
									type: "DYNAMIC_ADD_VIEW",
									region: "/CONTENT",
									component: ShowcaseOverview,
									models: [{ modelType: "overview", name: "Product-overview" }]
								}
							]
						}
					},
					{
						name: "product-detail-standalone",
						matches: (d) => d.section === SECTION && d.feature === FEATURE && !!d.model && !!d.instance,
						sceneChange: {
							onEnter: [
								{
									type: "DYNAMIC_ADD_VIEW",
									region: "/CONTENT",
									component: RelationshipFormEngine,
									constraints: { type: "MasterDetail", preferredWidth: 8 },
									models: [
										{
											modelType: "form",
											name: formModelName("ProductBrandStandalone-form", arch),
											documentModel: "Product-document"
										},
										{
											modelType: "form",
											name: formModelName("BundleBrandStandalone-form", arch),
											documentModel: "Bundle-document"
										}
									]
								}
							]
						}
					}
				]
			}
		]
	};
}
