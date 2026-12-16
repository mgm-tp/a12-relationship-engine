// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { useState, useContext, useCallback } from "react";
import type React from "react";

import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import { Icon, Button as BaseButton } from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { pickLocalizedText } from "../../languages/index.js";

import { ConfirmationDialog } from "./ConfirmationDialog.js";

/**
 * Props for the ButtonNG renderer.
 * @experimental
 */
export namespace ButtonNG {
	/** @experimental */
	export interface Props {
		/** The UI model button element to render. */
		readonly buttonElement: RelationshipUiModel.ButtonElement;
		/** Handler called when the button is confirmed/clicked. */
		readonly onClick: () => void;
		/** Whether the button is disabled. */
		readonly disabled?: boolean;
	}
}

/**
 * Button renderer for a single `ButtonElement` from the UI model.
 * @experimental
 */
export function ButtonNG({ buttonElement, onClick, disabled }: ButtonNG.Props): React.ReactNode {
	const [confirmationVisible, setConfirmationVisible] = useState(false);
	const { locale } = useContext(LocalizerContext);

	const label = buttonElement.label ? pickLocalizedText(buttonElement.label, locale.language) : undefined;
	const description = buttonElement.description
		? pickLocalizedText(buttonElement.description, locale.language)
		: undefined;

	const icon = buttonElement.icon ? (
		<Icon iconTheme={buttonElement.icon.theme ?? "outlined"}>{buttonElement.icon.name}</Icon>
	) : undefined;

	const className = buttonElement.styles?.join(" ");

	const handleClick = useCallback(() => {
		if (buttonElement.confirmation) {
			setConfirmationVisible(true);
		} else {
			onClick();
		}
	}, [buttonElement.confirmation, onClick]);

	const handleConfirm = useCallback(() => {
		setConfirmationVisible(false);
		onClick();
	}, [onClick]);

	const handleCancel = useCallback(() => {
		setConfirmationVisible(false);
	}, []);

	return (
		<>
			<BaseButton
				label={buttonElement.labelHidden ? undefined : label}
				title={description ?? (buttonElement.labelHidden ? label : undefined)}
				icon={icon}
				primary={buttonElement.primary}
				destructive={buttonElement.destructive}
				labelHidden={buttonElement.labelHidden}
				className={className}
				disabled={disabled}
				onClick={handleClick}
			/>
			{confirmationVisible && buttonElement.confirmation && (
				<ConfirmationDialog
					confirmation={buttonElement.confirmation}
					onConfirm={handleConfirm}
					onCancel={handleCancel}
				/>
			)}
		</>
	);
}
