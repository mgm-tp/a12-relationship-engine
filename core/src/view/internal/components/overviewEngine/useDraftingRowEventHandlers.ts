// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { useDispatch, useSelector } from "react-redux";

import { type JSONDocument, OverviewEngineSelectors } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowEventHandlerGetter } from "@com.mgmtp.a12.widgets/widgets-core";

import { ChangelogSelectors, RelationshipEngineActions } from "../../../../store/index.js";
import { useRelationshipEngineComponentContext } from "../../context/ComponentContext.js";

/**
 * Routes clicks on drafting rows (documents and links created but not saved) to
 * `onDraftingRowClicked` / `onDraftingLinkClicked` instead of Overview Engine's row click, so the
 * middlewares can open the locally created document. Other rows keep Overview Engine's handlers.
 *
 * Drafting rows are routed whatever Overview Engine decided for the row (interactive, disabled pane),
 * as the legacy table did; only a non-interactive `rowActivation` leaves them without `onClick`.
 * @internal
 */
export function useDraftingRowEventHandlers(
	rowEventHandlers: RowEventHandlerGetter<JSONDocument> | undefined
): RowEventHandlerGetter<JSONDocument> | undefined {
	const { uiModel, activityId, dataHolderDescriptor, sourceDocRef } = useRelationshipEngineComponentContext();
	const { relationshipName, targetRole } = uiModel.content;
	const dispatch = useDispatch();
	const rowActivation = useSelector(OverviewEngineSelectors.modelsState(activityId))?.overviewModel?.content
		.rowActivation;

	const draftingDocs = useSelector(
		ChangelogSelectors.draftingDocs(activityId, sourceDocRef, relationshipName, targetRole)
	);
	const draftingLinks = useSelector(
		ChangelogSelectors.draftingLinks(activityId, sourceDocRef, relationshipName, targetRole)
	);

	return React.useMemo(() => {
		if (dataHolderDescriptor.type !== "selected" || (draftingDocs.length === 0 && draftingLinks.length === 0)) {
			return rowEventHandlers;
		}

		const draftingDocRefs = new Set(
			draftingDocs.map(function toDocRef(entry) {
				return entry.docRef;
			})
		);
		const draftingLinkIds = new Set(
			draftingLinks.map(function toLinkId(entry) {
				return entry.linkId;
			})
		);
		const customEvent = rowActivation?.type === "event" ? rowActivation.event : undefined;

		return function draftingRowEventHandlers(params) {
			const handlers = rowEventHandlers?.(params) ?? {};
			const { id: documentId, linkId } = params.row;
			const isDraftingLink = linkId !== undefined && draftingLinkIds.has(linkId);

			if (!isDraftingLink && !draftingDocRefs.has(documentId)) {
				return handlers;
			}

			if (rowActivation?.type === "non_interactive") {
				return {};
			}

			if (isDraftingLink) {
				return {
					...handlers,
					onClick: () => {
						dispatch(
							RelationshipEngineActions.Events.onDraftingLinkClicked({
								activityId,
								documentId,
								linkId,
								dataHolderDescriptor,
								customEvent
							})
						);
					}
				};
			}

			return {
				...handlers,
				onClick: () => {
					dispatch(
						RelationshipEngineActions.Events.onDraftingRowClicked({
							activityId,
							documentId,
							linkId,
							dataHolderDescriptor,
							customEvent
						})
					);
				}
			};
		};
	}, [rowEventHandlers, dataHolderDescriptor, draftingDocs, draftingLinks, rowActivation, dispatch, activityId]);
}
