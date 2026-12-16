// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import { createContext, useContextSelector } from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../models/index.js";
import type { RelationshipEngineDataHolder } from "../../../store/index.js";

/**
 * Component-level context shared between a top-level RE component (DualPane, TableList)
 * and its internal subtree. Avoids prop drilling of common values into customizable
 * sub-components (e.g. custom TableBody, custom Heading replacements).
 * @internal
 */
export interface RelationshipEngineComponentContext {
	/** Activity ID owning this component instance. */
	readonly activityId: string;
	/** Serialized instance ID for this component. */
	readonly instanceId: string;
	/** UI model driving this component. */
	readonly uiModel: RelationshipUiModel;
	/** Descriptor for the selected-items (link) data holder. */
	readonly dataHolderDescriptor:
		| RelationshipEngineDataHolder.SelectedItemsDataHolder["descriptor"]
		| RelationshipEngineDataHolder.AvailableItemsDataHolder["descriptor"];
	/** Source document reference resolved once by the providing component; `undefined` while unresolved. */
	readonly sourceDocRef: string | undefined;
}

const ComponentContext = createContext<RelationshipEngineComponentContext>({} as RelationshipEngineComponentContext);
ComponentContext.displayName = "RelationshipEngineComponentContext";

export namespace RelationshipEngineComponentContextProvider {
	export interface Props extends RelationshipEngineComponentContext {
		readonly children: React.ReactNode;
	}
}

/**
 * Provides component-level context to a subtree of RE components.
 * Must be rendered by top-level components (DualPane, TableList) once per instance.
 * @internal
 */
export function RelationshipEngineComponentContextProvider(
	props: RelationshipEngineComponentContextProvider.Props
): React.ReactNode {
	const {
		activityId,
		uiModel,
		dataHolderDescriptor: linkDataHolderDescriptor,
		instanceId,
		sourceDocRef,
		children
	} = props;
	const value = React.useMemo<RelationshipEngineComponentContext>(
		() => ({ activityId, uiModel, dataHolderDescriptor: linkDataHolderDescriptor, instanceId, sourceDocRef }),
		[activityId, uiModel, linkDataHolderDescriptor, instanceId, sourceDocRef]
	);

	return React.createElement(ComponentContext.Provider, { value }, children);
}

/**
 * Subscribes to a single derived value from the component-level RE context.
 * @internal
 */
export function useRelationshipEngineComponentSelector<T>(selector: (ctx: RelationshipEngineComponentContext) => T): T {
	return useContextSelector(ComponentContext, selector);
}

/**
 * Hook to access the component-level RE context.
 * Must be called within a subtree wrapped by `RelationshipEngineComponentContextProvider`.
 */
export function useRelationshipEngineComponentContext(): RelationshipEngineComponentContext {
	return useContextSelector(ComponentContext, (ctx) => ctx);
}
