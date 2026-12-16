// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as React from "react";
import { useMemo, useContext, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";

import { ModelSelectors } from "@com.mgmtp.a12.client/client-core";
import { VariantSelection, defaultVariantSelectionMapper } from "@com.mgmtp.a12.client/client-core/heterogeneity";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import {
	Icon,
	ModalOverlay,
	ActionContentbox,
	ContentBoxElements,
	Button as ButtonWidget
} from "@com.mgmtp.a12.widgets/widgets-core";

import type { Dialog } from "../../../../store/index.js";
import { RelationshipEngineActions } from "../../../../store/index.js";
import { RESOURCE_KEYS, createLocalizable } from "../../languages/index.js";

export namespace VariantSelectionDialog {
	export interface Props {
		readonly dialogState: Dialog.VariantSelection;
	}
}

/**
 * Dialog component for selecting a variant/subtype when creating a new entity.
 * Uses the VariantSelection component from client-core.
 */
export const VariantSelectionDialog: React.FC<VariantSelectionDialog.Props> = React.memo(
	function VariantSelectionDialog({ dialogState }) {
		const { localizer } = useContext(LocalizerContext);
		const dispatch = useDispatch();

		const handleClose = useCallback(() => {
			dispatch(
				RelationshipEngineActions.Events.dialogClosed({
					activityId: dialogState.context.activityId
				})
			);
		}, [dispatch, dialogState.context.activityId]);

		const handleSelect = useCallback(
			(documentModelId: string) => {
				dispatch(
					RelationshipEngineActions.Events.dialogConfirmed({
						activityId: dialogState.context.activityId,
						selectedDocumentModelId: documentModelId
					})
				);
			},
			[dispatch, dialogState.context.activityId]
		);

		const modelGraph = useSelector(ModelSelectors.modelGraph());
		const variants = useMemo(() => {
			const targetDocumentModel = modelGraph.documentModels.find(
				(dm) => dm.modelId === dialogState.targetDocumentModelId
			);

			if (!targetDocumentModel) {
				return [];
			}

			return defaultVariantSelectionMapper(modelGraph, localizer)(targetDocumentModel);
		}, [modelGraph, localizer, dialogState.targetDocumentModelId]);

		return (
			<ModalOverlay closeOnEsc closeOnOutsideClick onClose={handleClose}>
				<ActionContentbox
					headingElements={
						<ContentBoxElements.Title
							text={localizer(createLocalizable(RESOURCE_KEYS.relationshipengine.variant.selection.title))}
							ariaLevel={1}
						/>
					}
					headingButtons={[
						<ContentBoxElements.HeadingAddon key="cancel">
							<ButtonWidget onClick={handleClose} icon={<Icon>close</Icon>} invert />
						</ContentBoxElements.HeadingAddon>
					]}>
					<VariantSelection variants={variants} onSelect={handleSelect} />
				</ActionContentbox>
			</ModalOverlay>
		);
	}
);
