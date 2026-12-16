// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DynamicConfiguration } from "@com.mgmtp.a12.client/client-core";
import { NullRegionLayoutNG, ModuleRegistryProvider } from "@com.mgmtp.a12.client/client-core";
import { FormEngineViews } from "@com.mgmtp.a12.formengine/formengine-core";

type Params = {
	linkFormModel: string;
	linkDocumentModel: string;
};

/**
 * @internal
 * Name of the dynamic region the link-form module renders its `FormEngine` view into.
 *
 * Shared between this module's own region declaration and every view-layer render site: both sides must use
 * the exact same string, or the region resolves to an empty layout with no views and nothing renders.
 */
export const LINK_FORM_REGION = "RelationshipEngineLinkFormRegion";

export function ensureDynamicLinkFormModule(params: Params): void {
	const registry = ModuleRegistryProvider.getInstance();
	const dynamicModule = createDynamicLinkFormModule(params);
	const alreadyRegistered = registry.getAllModules().some((candidate) => candidate.id === dynamicModule.id);

	if (!alreadyRegistered) {
		registry.addModule(dynamicModule);
	}
}

function createDynamicLinkFormModule(params: Params): DynamicConfiguration {
	return {
		id: `dynamic_link_form_module_${params.linkFormModel}`,
		flows: [
			{
				name: `DynamicFlow${params.linkFormModel}`,
				scenes: [
					{
						name: `DynamicScene${params.linkFormModel}`,
						matches: (descriptor) => {
							return (
								descriptor.model === params.linkDocumentModel &&
								descriptor.instance !== undefined &&
								descriptor.dynamicLinkForm !== undefined
							);
						},
						sceneChange: {
							onEnter: [
								{
									type: "DYNAMIC_ADD_VIEW",
									component: FormEngineViews.FormEngine,
									region: LINK_FORM_REGION,
									models: [
										{
											modelType: "form",
											name: params.linkFormModel
										}
									]
								}
							]
						}
					}
				]
			}
		],
		regions: [
			{
				name: LINK_FORM_REGION,
				layout: NullRegionLayoutNG
			}
		]
	};
}
