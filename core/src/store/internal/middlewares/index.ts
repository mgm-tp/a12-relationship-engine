// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Middleware } from "redux";

import { onAddDocumentMiddleware } from "./onAddDocument.js";
import { onAttachmentValueChangedMiddleware } from "./onAttachmentValueChanged.js";
import { onDetachedRepeatTransactionMiddleware } from "./onDetachedRepeatTransaction.js";
import { onDialogClosedMiddleware, onDialogConfirmedMiddleware } from "./onDialogEvents.js";
import { onFieldValueChangedMiddleware } from "./onFieldValueChanged.js";
import { onLinkAddedRequestedMiddleware } from "./onLinkAddedRequested.js";
import { onLinkDeletedMiddleware } from "./onLinkDeleted.js";
import { onLinkDocumentEditRequestedMiddleware } from "./onLinkDocumentEditRequested.js";
import { onLinkRestoredMiddleware } from "./onLinkRestored.js";
import { onLinkRowClickedMiddleware } from "./onLinkRowClicked.js";
import { onMultiSelectValueChangedMiddleware } from "./onMultiSelectValueChanged.js";
import { onOpenEditModalMiddleware } from "./onOpenEditModal.js";
import type { RelationshipEngineMiddlewareOptions } from "./types.js";

/** @internal */
export function createRelationshipEngineMiddlewares(_options?: RelationshipEngineMiddlewareOptions): Middleware[] {
	return [
		onFieldValueChangedMiddleware,
		onMultiSelectValueChangedMiddleware,
		onAttachmentValueChangedMiddleware,
		onLinkAddedRequestedMiddleware,
		onLinkDocumentEditRequestedMiddleware,
		onLinkDeletedMiddleware,
		onLinkRestoredMiddleware,
		onLinkRowClickedMiddleware,
		onDetachedRepeatTransactionMiddleware,
		onOpenEditModalMiddleware,
		onAddDocumentMiddleware,
		onDialogConfirmedMiddleware,
		onDialogClosedMiddleware
	];
}
