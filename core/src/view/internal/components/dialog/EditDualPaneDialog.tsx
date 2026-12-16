// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as React from "react";
import { useMemo, useState, useContext, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";

import { LocaleSelectors } from "@com.mgmtp.a12.client/client-core";
import { AriaLevelContext } from "@com.mgmtp.a12.formengine/formengine-core";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import { ButtonGroup, ModalOverlay, ActionContentbox, ContentBoxElements } from "@com.mgmtp.a12.widgets/widgets-core";

import { RelationshipEngineEvents } from "../../../../models/index.js";
import type { Dialog } from "../../../../store/index.js";
import { ModelSelectors } from "../../../../store/index.js";
import { serializeInstanceId } from "../../../../store/index.js";
import { toEditModalComponent } from "../../../../store/index.js";
import { RelationshipEngineActions } from "../../../../store/index.js";
// eslint-disable-next-line no-restricted-imports
import { useRelationshipEngineContext } from "../../../internal/context/RelationshipEngineContext.js";
import { RESOURCE_KEYS, createLocalizable, pickLocalizedText } from "../../languages/index.js";
import type { DualPaneNG } from "../dualPane/DualPane.js";
import { ConfirmationDialog } from "../shared/ConfirmationDialog.js";
import { useEffectiveReadonly } from "../shared/useEffectiveReadonly.js";

import { resolveDialogContainerStyle } from "./utils.js";

export namespace EditDualPaneDialog {
	export interface Props {
		readonly dialog: Dialog.Edit;
	}
}

/**
 * Dialog for editing a TableList link in a modal.
 */
export function EditDualPaneDialog({ dialog }: EditDualPaneDialog.Props): React.ReactElement | null {
	const { activityId, instanceId } = dialog;
	const dispatch = useDispatch();
	const [dismissConfirmationVisible, setDismissConfirmationVisible] = useState(false);
	const { localizer } = useContext(LocalizerContext);
	const { language } = useSelector(LocaleSelectors.locale());
	const Button = useRelationshipEngineContext((ctx) => ctx.componentMap.Button);

	const uiModels = useSelector(ModelSelectors.uiModels(activityId));

	const uiModel = useMemo(() => {
		return uiModels.find((b) => {
			const bInstanceId = serializeInstanceId(b.header.id, b.content.component.componentType);

			return bInstanceId === instanceId;
		});
	}, [uiModels, instanceId]);

	const handleClose = useCallback(() => {
		dispatch(RelationshipEngineActions.Events.editModalConfirmed({ activityId, checkpointId: dialog.checkpointId }));
	}, [dispatch, activityId, dialog.checkpointId]);

	const handleCancel = useCallback(() => {
		dispatch(RelationshipEngineActions.Events.editModalCancelled({ activityId, checkpointId: dialog.checkpointId }));
	}, [dispatch, activityId, dialog.checkpointId]);

	const editConfig = uiModel?.content.component.editConfiguration;

	const dualPaneProps: DualPaneNG.Props | undefined = useMemo(() => {
		const dualPaneComponent = uiModel ? toEditModalComponent(uiModel.content.component) : undefined;

		if (!uiModel || !dualPaneComponent) {
			return undefined;
		}

		return {
			uiModel: {
				...uiModel,
				content: {
					...uiModel.content,
					component: dualPaneComponent
				}
			},
			activityId: activityId,
			parentInstanceId: instanceId
		};
	}, [uiModel, activityId, instanceId]);

	const dialogTitle = useMemo(() => {
		if (editConfig?.dialogTitle && editConfig.dialogTitle.length > 0) {
			return pickLocalizedText(editConfig.dialogTitle, language);
		}

		return localizer(createLocalizable(RESOURCE_KEYS.relationshipengine.dialog.title));
	}, [editConfig?.dialogTitle, language, localizer]);

	const buttons = uiModel?.content.component.buttons ?? [];
	const closeButtonElement = buttons.find((b) => b.event === RelationshipEngineEvents.SUBMIT_EDIT_MODAL);
	const cancelButtonElement = buttons.find((b) => b.event === RelationshipEngineEvents.CANCEL_EDIT_MODAL);
	const dismissConfirmation = cancelButtonElement?.confirmation;

	// Esc and an outside click reach `onClose`, not the Cancel button. They discard too, so they take
	// the cancel path and raise that button's confirmation here.
	const handleDismiss = useCallback(() => {
		if (dismissConfirmation) {
			setDismissConfirmationVisible(true);
		} else {
			handleCancel();
		}
	}, [dismissConfirmation, handleCancel]);

	const confirmDismiss = useCallback(() => {
		setDismissConfirmationVisible(false);
		handleCancel();
	}, [handleCancel]);

	const abortDismiss = useCallback(() => setDismissConfirmationVisible(false), []);

	const containerAttributes = useMemo(() => {
		return {
			style: resolveDialogContainerStyle(
				editConfig?.dialogWidth,
				editConfig?.dialogMaxWidth,
				editConfig?.dialogMaxHeight
			)
		};
	}, [editConfig?.dialogMaxHeight, editConfig?.dialogMaxWidth, editConfig?.dialogWidth]);

	const DualPaneComponent = useRelationshipEngineContext((ctx) => ctx.componentMap.DualPane);

	const effectiveReadonly = useEffectiveReadonly(activityId, undefined);

	if (!dualPaneProps) {
		return null;
	}

	const footer = (
		<ContentBoxElements.Footer>
			<ButtonGroup alignment="right">
				{cancelButtonElement && (
					<Button buttonElement={cancelButtonElement} onClick={handleCancel} disabled={effectiveReadonly} />
				)}
				{closeButtonElement && (
					<Button buttonElement={closeButtonElement} onClick={handleClose} disabled={effectiveReadonly} />
				)}
			</ButtonGroup>
		</ContentBoxElements.Footer>
	);

	return (
		<>
			<ModalOverlay containerAttributes={containerAttributes} onClose={handleDismiss} closeOnEsc closeOnOutsideClick>
				<ActionContentbox
					headingElements={<ContentBoxElements.Title text={dialogTitle} ariaLevel={1} />}
					footer={footer}>
					<AriaLevelContext.Provider value={{ ariaLevel: 2 }}>
						<DualPaneComponent {...dualPaneProps} />
					</AriaLevelContext.Provider>
				</ActionContentbox>
			</ModalOverlay>
			{dismissConfirmationVisible && dismissConfirmation && (
				<ConfirmationDialog confirmation={dismissConfirmation} onConfirm={confirmDismiss} onCancel={abortDismiss} />
			)}
		</>
	);
}
