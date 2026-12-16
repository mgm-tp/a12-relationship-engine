// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Event name constants for RE-specific Overview Model row actions and event buttons.
 * These are the values used in `RowAction.event` and `EventButton.event` fields of
 * Overview Models that are referenced by a Relationship UI Model.
 *
 * RE middleware observes these events from the Overview Engine and translates them
 * into the corresponding RE actions.
 * @internal
 */
export enum RelationshipEngineEvents {
	/** Row action on the Available Items pane: adds the selected candidate as a link. */
	ADD_LINK = "event_add_link",
	/** Row action on the Selected Items pane: removes the link for the row. */
	DELETE_LINK = "event_delete_link",
	/** Row action on the Selected Items pane: re-adds a locally deleted link. Hidden by default; RE toggles visibility at runtime. */
	RESTORE_LINK = "event_restore_link",
	/** Row action on the Selected Items pane: opens the link document in an edit form. Only applicable when a link form model is configured. */
	EDIT_LINK_DOCUMENT = "event_edit_link_document",
	/** Button that opens the dual pane edit dialog. */
	OPEN_EDIT_MODAL = "event_open_edit_modal",
	/** Button that creates a new document and links it. */
	ADD_DOCUMENT = "event_add_document",
	/** Button for cancelling/closing the edit dialog without saving. */
	CANCEL_EDIT_MODAL = "event_cancel_edit_modal",
	/** Button for submitting/closing the edit dialog with saving. */
	SUBMIT_EDIT_MODAL = "event_submit_edit_modal",
	/** Button for the "open document" action. */
	OPEN_DOCUMENT = "event_open_document"
}
