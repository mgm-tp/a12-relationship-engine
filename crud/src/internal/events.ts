// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Event name constants of the events, that are commonly handled by the engines.
 *
 * They can be used to prevent hard-coded event name strings.
 * The engines of the CRUD extension are configured to handle those events by default.
 */
export namespace EventNames {
	/**
	 * Usually used for the event that triggers submission and termination of an activity
	 */
	export const FORM_SUBMIT = "event_submit";
	/**
	 * Usually used for the same purpose of and interchangeable to FORM_SUBMIT above
	 */
	export const FORM_SUBMIT_SAVE = "event_save";
	/**
	 * Usually used for the event that triggers submission of activity data without terminating the activity
	 */
	export const FORM_SAVE = "CRUD::SAVE";
	/**
	 * Usually used for the event that triggers termination of an activity
	 */
	export const FORM_CANCEL = "event_cancel";
	/**
	 * Usually used for the event that triggers the creation of a new overview entry
	 */
	export const OVERVIEW_ADD = "add";
	/**
	 * Usually used for the event that triggers the deletion of an existing overview entry
	 */
	export const OVERVIEW_DELETE = "delete";
}
