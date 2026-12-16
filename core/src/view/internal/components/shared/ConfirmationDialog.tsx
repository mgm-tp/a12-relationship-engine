// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { useContext } from "react";

import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import {
	ModalNotification,
	Button as BaseButton,
	ButtonGroup as BaseButtonGroup
} from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { RESOURCE_KEYS, createLocalizable, pickLocalizedText } from "../../languages/index.js";

export namespace ConfirmationDialog {
	export interface Props {
		/** Title and message, as declared on the UI model button element. */
		readonly confirmation: RelationshipUiModel.ButtonConfirmation;
		/** The user accepted; the caller runs the action. */
		readonly onConfirm: () => void;
		/** The user dismissed; the action must not run. */
		readonly onCancel: () => void;
	}
}

/** Warning dialog for a `ButtonElement.confirmation`, shown before its action runs. @internal */
export function ConfirmationDialog({ confirmation, onConfirm, onCancel }: ConfirmationDialog.Props) {
	const { localizer, locale } = useContext(LocalizerContext);

	const title = confirmation.title ? pickLocalizedText(confirmation.title, locale.language) : undefined;
	const message = confirmation.message ? pickLocalizedText(confirmation.message, locale.language) : undefined;
	const okLabel = localizer(createLocalizable(RESOURCE_KEYS.relationshipengine.dialog.confirmation.ok));
	const cancelLabel = localizer(createLocalizable(RESOURCE_KEYS.relationshipengine.dialog.confirmation.cancel));

	const footer = (
		<BaseButtonGroup alignment="right">
			<BaseButton label={cancelLabel} onClick={onCancel} />
			<BaseButton primary destructive label={okLabel} onClick={onConfirm} />
		</BaseButtonGroup>
	);

	return (
		<ModalNotification variant="warning" title={title} footer={footer} onClose={onCancel} closeOnEsc>
			{message && <p>{message}</p>}
		</ModalNotification>
	);
}
