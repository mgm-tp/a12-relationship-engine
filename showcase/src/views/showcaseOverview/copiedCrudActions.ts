// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { actionCreatorFactory } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

/**
 * Copies of the crud action creators, which trigger the real CRUD Sagas.
 */
export namespace CopiedCRUDActions {
	const factory = actionCreatorFactory("CRUD");

	/**
	 * Request the creation of a new document in a new sub-activity. If a sub-activity already exists,
	 * request the cancellation of it.
	 */
	export const createNewDocument = factory<CreateNewDocumentPayload>("CREATE_NEW_DOCUMENT");

	export interface CreateNewDocumentPayload {
		/**
		 * Source activity id
		 */
		readonly activityId: string;

		/** The model the document is based on */
		readonly model: string;
	}

	/**
	 * Request the selection of a row for editing in a sub-activity. If a sub-activity already exists,
	 * request the cancellation of it.
	 */
	export const selectRow = factory<SelectRowPayload>("SELECT_ROW");

	export interface SelectRowPayload {
		/**
		 * Target activity id
		 */
		readonly activityId: string;

		/** The instanceId of the selected row/document */
		readonly instanceId: string;
	}

	/**
	 * Request the deletion of a row/document. If an edit sub-activity is open for the same instance,
	 * request its cancellation first.
	 */
	export const deleteRow = factory<DeleteRowPayload>("DELETE_ROW");

	export interface DeleteRowPayload {
		/**
		 * Target activity id
		 */
		readonly activityId: string;

		/** The instanceId of the row/document to delete */
		readonly instanceId: string;
	}
}
