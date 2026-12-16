// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
export { RESOURCE_KEYS as RELATIONSHIP_RESOURCE_KEYS } from "./languages/index.js";
export { RelationshipViews } from "./views.js";
export { RelationshipFactories } from "./factories.js";
export { RelationshipActions } from "./actions.js";
export { RelationshipReducers } from "./reducers.js";
export { RelationshipSelectors } from "./selectors.js";
export { Relationship } from "./relationship.js";
export type { WithComponentProvider, CreateRelationshipFormModelMapType } from "./ui/FormEngineCustomWidgets.js";
export {
	RelationshipFormModelMap,
	useIsBoundModelElement,
	createRelationshipFormModelMap
} from "./ui/FormEngineCustomWidgets.js";
export type { DualPaneSelectionProps } from "./ui/components/DualPaneSelection.js";
export { DualPaneSelection } from "./ui/components/DualPaneSelection.js";
export type { TableListProps, ModelableEditDialogProps, EditDialogButtonProps } from "./ui/components/TableList.js";
export { LinkTableTemplate as TableList } from "./ui/components/TableList.js";
export type { DropDownSelectionProps, DropDownSelectionState } from "./ui/components/DropDownSelection.js";
export { DropDownSelection } from "./ui/components/DropDownSelection.js";

export type {
	SingleSelectionProps,
	MultiSelectionProps,
	ListProps,
	LocalizationProps,
	EditDocumentProps,
	SingleSelectionItem,
	MultiSelectionItem,
	ListItem,
	Items,
	RelationshipDocument
} from "./ui/components/api.js";

export type { LocalizedLabelConfig } from "./ui/components/util.js";

export type { ProgressIndicatorContext } from "./ui/components/ProgressIndicatorContext.js";
export {
	ProgressIndicatorContextProvider,
	useProgressIndicatorContext
} from "./ui/components/ProgressIndicatorContext.js";
