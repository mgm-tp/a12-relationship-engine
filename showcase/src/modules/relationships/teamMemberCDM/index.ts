// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DynamicFlow, DynamicConfiguration } from "@com.mgmtp.a12.client/client-core";

import type { ViewNGComponents, RelationshipEngineArch } from "../../../viewNGComponents.js";
import { formModelName } from "../formModelName.js";

const SECTION = "Relationships";
const MODULE = "TeamMemberCDM";

function createFlows(
	{ ShowcaseOverview, RelationshipFormEngine }: ViewNGComponents,
	arch: RelationshipEngineArch
): DynamicFlow[] {
	return [
		{
			name: "TeamMemberCDMFlow",
			scenes: [
				{
					name: "TeamMemberCDMOverview",
					matches: (d) => d.section === SECTION && !d.instance && d.module === MODULE,
					sceneChange: {
						onEnter: [
							{ type: "DYNAMIC_CLEAR_REGION", region: "/CONTENT" },
							{
								type: "DYNAMIC_ADD_VIEW",
								region: "/CONTENT",
								component: ShowcaseOverview,
								constraints: { type: "MasterDetail" },
								models: [{ modelType: "overview", name: "TeamMemberCDM-overview" }]
							}
						]
					}
				},
				{
					name: "TeamMemberCDMForm",
					matches: (d) => d.section === SECTION && d.model === "Member-document" && !!d.instance && d.module === MODULE,
					sceneChange: {
						onEnter: [
							{
								type: "DYNAMIC_ADD_VIEW",
								region: "/CONTENT",
								component: RelationshipFormEngine,
								models: [{ modelType: "form", name: formModelName("TeamMemberCDM-form", arch) }]
							}
						]
					}
				},
				{
					name: "TeamMemberCDMTeamForm",
					matches: (d) => d.section === SECTION && d.model === "Team-document" && !!d.instance && d.module === MODULE,
					sceneChange: {
						onEnter: [
							{
								type: "DYNAMIC_ADD_VIEW",
								region: "/CONTENT",
								component: RelationshipFormEngine,
								models: [{ modelType: "form", name: "Team-form" }]
							}
						]
					}
				}
			]
		}
	];
}

export function createTeamMemberCDMModule(views: ViewNGComponents, arch: RelationshipEngineArch): DynamicConfiguration {
	return {
		id: "relationships.teamMemberCdm",
		flows: createFlows(views, arch)
	};
}
