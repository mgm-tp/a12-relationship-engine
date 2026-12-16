// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import { createContext, useContextSelector } from "@com.mgmtp.a12.widgets/widgets-core";

import type { ComponentMap } from "../componentMap.js";
import type { WidgetMap } from "../widgetMap.js";

/**
 * Resolved context type for the Relationship Engine.
 */
export interface RelationshipEngineContextType {
	readonly componentMap: ComponentMap;
	readonly widgetMap: WidgetMap;
}

/**
 * Optimized context using the widgets-core selector-based context API.
 * Allows consumers to cherry-pick specific values without unnecessary re-renders.
 * @internal
 */
const RelationshipEngineContext = createContext<RelationshipEngineContextType | undefined>(undefined);
RelationshipEngineContext.displayName = "RelationshipEngineContext";

export namespace RelationshipEngineContextProvider {
	/**
	 * Props for the Relationship Engine context provider.
	 */
	export interface Props {
		readonly componentMap: ComponentMap;
		readonly widgetMap: WidgetMap;
		readonly children: React.ReactNode;
	}
}

/**
 * Provider for the Relationship Engine context.
 */
export function RelationshipEngineContextProvider(props: RelationshipEngineContextProvider.Props): React.ReactNode {
	const { componentMap, widgetMap, children } = props;
	const value = React.useMemo<RelationshipEngineContextType>(
		() => ({ componentMap, widgetMap }),
		[componentMap, widgetMap]
	);

	return React.createElement(RelationshipEngineContext.Provider, { value }, children);
}

/**
 * Selector-based hook to access parts of the Relationship Engine context.
 * Cherry-picks specific values to avoid unnecessary re-renders.
 *
 * @example
 * ```ts
 * const OverviewEngine = useRelationshipEngineContext(ctx => ctx.componentMap.OverviewEngine);
 * const widgetMap = useRelationshipEngineContext(ctx => ctx.widgetMap);
 * ```
 */
export function useRelationshipEngineContext<T>(selector: (context: RelationshipEngineContextType) => T): T {
	return useContextSelector(RelationshipEngineContext, (c) => {
		if (c === undefined) {
			throw new Error(
				"useRelationshipEngineContext must be used inside <RelationshipEngineContextProvider>. " +
					"Wrap your components with the provider and pass componentMap and widgetMap props."
			);
		}

		return selector(c);
	});
}
