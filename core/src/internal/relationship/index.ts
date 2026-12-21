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
export {
	RelationshipFormModelMap,
	useIsBoundModelElement,
	createRelationshipFormModelMap,
	WithComponentProvider,
	CreateRelationshipFormModelMapType
} from "./ui/FormEngineCustomWidgets.js";
export { DualPaneSelection, DualPaneSelectionProps } from "./ui/components/DualPaneSelection.js";
export {
	LinkTableTemplate as TableList,
	TableListProps,
	ModelableEditDialogProps,
	EditDialogButtonProps
} from "./ui/components/TableList.js";
export {
	DropDownSelection,
	DropDownSelectionProps,
	DropDownSelectionState
} from "./ui/components/DropDownSelection.js";

export {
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

export { LocalizedLabelConfig } from "./ui/components/util.js";

export {
	ProgressIndicatorContext,
	ProgressIndicatorContextProvider,
	useProgressIndicatorContext
} from "./ui/components/ProgressIndicatorContext.js";
