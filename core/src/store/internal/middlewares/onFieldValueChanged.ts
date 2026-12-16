// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Middleware } from "redux";

import { Events, DocumentPath, FormEngineActions } from "@com.mgmtp.a12.formengine/formengine-core";

import { RelationshipEngineActions } from "../actions.js";
import { ChangelogSelectors } from "../selectors/changelog.js";
import { DocumentSelectors } from "../selectors/document.js";
import { LinkSelectors } from "../selectors/link.js";
import type { Changelog } from "../state.js";
import { dispatchScdmComputation } from "../utils/scdmComputation.js";

export const onFieldValueChangedMiddleware: Middleware = (store) => (next) => (action) => {
	const result = next(action);

	if (!FormEngineActions.event.match(action) || !Events.valueChange.match(action.payload.engineEvent)) {
		return result;
	}

	const { activityId, engineEvent } = action.payload;
	const state = store.getState();

	if (!ChangelogSelectors.changelog(activityId)(state)) {
		return result;
	}

	const { path, value } = engineEvent.payload;

	const docRefResult = DocumentSelectors.docRef(activityId, path)(state);

	if (!docRefResult) {
		return result;
	}

	const { docRef, documentModelName, targetInstancePath } = docRefResult;
	const targetPath = DocumentPath.fromString(targetInstancePath);
	const linkRef = docRef ? LinkSelectors.linkByLinkDocRef(activityId, docRef)(state) : undefined;

	if (linkRef) {
		const linkDocChanged: Changelog.LinkDocChanged = {
			kind: "linkDocChanged",
			linkId: linkRef.id,
			linkRef,
			documentModelName,
			path: targetPath,
			value
		};

		store.dispatch(RelationshipEngineActions.Commands.addChangeLog({ activityId, change: linkDocChanged }));
		dispatchScdmComputation(activityId, state, store);

		return result;
	}

	const docChanged: Changelog.DocChanged = {
		kind: "docChanged",
		docRef,
		documentModelName,
		path: targetPath,
		value
	};

	store.dispatch(RelationshipEngineActions.Commands.addChangeLog({ activityId, change: docChanged }));
	dispatchScdmComputation(activityId, state, store);

	return result;
};
