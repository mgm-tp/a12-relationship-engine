// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

export * from "./base.js";
export type { LinkFormModel } from "./linkFormModel.js";
export { linkFormModel, linkFormModelByName } from "./linkFormModel.js";
export type { QueryModel } from "./queryModel.js";
export { queryModel } from "./queryModel.js";
export type { RootDocumentModel } from "./types.js";
/** @internal */
export type { RootFormModel } from "./rootFormModel.js";
/** @internal */
export { rootFormModel } from "./rootFormModel.js";
export {
	rootDocumentModel,
	sourceDocumentModel,
	targetDocumentModel,
	sourceDocumentModelName,
	relationshipModel
} from "./documentModel.js";
export { groupPath } from "./groupPath.js";
export { uiModels, uiModelByName } from "./uiModel.js";
export { linkDocumentModelName } from "./linkDocumentModelName.js";
export * from "./resolveFieldPathByElementRef.js";
/** @internal */
export { resolvedLinkFormModel } from "./resolvedLinkFormModel.js";
