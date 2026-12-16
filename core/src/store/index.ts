// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

export * from "./internal/parentLinkDescriptor.js";

export * from "./internal/state.js";
export * from "./internal/actions.js";
export * from "./internal/dataHolder.js";
export * from "./internal/utils/OEDataGraphUtils.js";
export * from "./internal/dataReducers/index.js";
export * from "./internal/middlewares/index.js";
export * from "./internal/middlewares/types.js";
export * from "./internal/sagas/index.js";
export * from "./internal/selectors/changelog.js";
export * from "./internal/selectors/document.js";
export * from "./internal/selectors/documentGraph.js";
export * from "./internal/selectors/dataHolder.js";
export * from "./internal/selectors/dropdown.js";
export * from "./internal/selectors/link.js";
export * from "./internal/selectors/model.js";
export * from "./internal/selectors/queryVariable.js";
export * from "./internal/selectors/sourceEntity.js";
export * from "./internal/selectors/thumbnail.js";
export * from "./internal/selectors/uiState.js";
/** @internal */
export { LINK_FORM_REGION } from "./internal/utils/dynamicLinkFormModule.js";
export * from "./internal/utils/linkIdAndDocRef.js";
export * from "./internal/utils/openLinkFormActivity.js";
export * from "./internal/utils/formModelLookup.js";
export * from "./internal/utils/instanceId.js";
export * from "./internal/utils/toEditModalComponent.js";
export * from "./internal/utils/toCdd.js";
export * from "./internal/utils/documentUtils.js";
export * from "./internal/utils/relationshipGroup.js";
export * from "./internal/utils/parentDocumentVariables.js";

/** @internal */
export { getLinkDocumentModelNameFromGraph } from "./internal/documentGraph/changes/shared/getLinkDocumentModelNameFromGraph.js";
/** @internal */
export { findDistinctTargetEntity } from "./internal/utils/linkParticipantPredicate.js";
