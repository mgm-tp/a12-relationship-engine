// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module extensions/relationship
 */

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { FormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";

import type { ComponentMap } from "./componentMap.js";
import { RelationshipEngineContextProvider } from "./context/RelationshipEngineContext.js";
import { CustomScreenElement } from "./CustomScreenElement.js";
import { DefaultWidgetMap, DefaultComponentMap } from "./default.js";
import { DetachedRepeat } from "./DetachRepeat.js";
import { Screen } from "./Screen.js";
import type { WidgetMap } from "./widgetMap.js";

/**
 * The form model map for Relationship Engine components.
 * Used as the return type of {@link RelationshipEngineFactories.createFormModelMap}.
 * @experimental
 */
export interface RelationshipEngineFormModelMap extends Partial<FormModelMap> {
	Screen: FormModelMap["Screen"];
	CustomScreenElement: FormModelMap["CustomScreenElement"];
	DetachedRepeat: FormModelMap["DetachedRepeat"];
}

/**
 * Options for customizing RE components via the factory.
 * @experimental
 */
export interface RelationshipEngineFormModelMapOptions {
	/** @experimental */
	readonly componentMap?: ComponentMap;
	/** @experimental */
	readonly widgetMap?: WidgetMap;
}

/** @internal */
export function createRelationshipEngineFormModelMap(
	options?: RelationshipEngineFormModelMapOptions
): RelationshipEngineFormModelMap {
	const config = {
		componentMap: options?.componentMap ?? DefaultComponentMap,
		widgetMap: options?.widgetMap ?? DefaultWidgetMap
	};

	return {
		Screen: {
			component: function ScreenWithDialogs(props: FormModelMap.FormModelComponentProps<FormModel.Screen>) {
				const content = <Screen {...props} />;

				return <RelationshipEngineContextProvider {...config}>{content}</RelationshipEngineContextProvider>;
			}
		},
		CustomScreenElement: {
			component: function CustomSectionWithComponentProvider(
				props: FormModelMap.FormModelComponentProps<FormModel.CustomScreenElement> &
					FormModelMap.CustomScreenElementProps
			) {
				return <CustomScreenElement {...props} />;
			}
		},
		DetachedRepeat: {
			component: function CustomSectionWithComponentProvider(
				props: FormModelMap.FormModelComponentProps<FormModel.DetachedRepeat>
			) {
				return <DetachedRepeat {...props} />;
			}
		}
	};
}
