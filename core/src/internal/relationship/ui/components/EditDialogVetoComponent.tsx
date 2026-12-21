// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import React, { useContext } from "react";

import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react/lib/main/index.js";
import { Button, ButtonGroup, ModalNotification } from "@com.mgmtp.a12.widgets/widgets-core";

import {
	descriptorTableListEditDialogVetoAbort,
	descriptorTableListEditDialogVetoDiscard,
	descriptorTableListEditDialogVetoMessage,
	descriptorTableListEditDialogVetoTitle
} from "../../localization.js";

/**
 * @internal
 */
export interface EditDialogVetoProps {
	readonly onDiscard: () => void;
	readonly onAbort: () => void;
}

/**
 * @internal
 */
export function EditDialogVetoComponent(props: EditDialogVetoProps): React.ReactNode {
	const localizer = useContext(LocalizerContext).localizer;

	const vetoDialog = (
		<ModalNotification
			title={localizer(descriptorTableListEditDialogVetoTitle())}
			variant="warning"
			closeOnEsc
			onClose={props.onDiscard}
			footer={
				<ButtonGroup alignment="right">
					<Button label={localizer(descriptorTableListEditDialogVetoAbort())} onClick={props.onAbort} />
					<Button
						label={localizer(descriptorTableListEditDialogVetoDiscard())}
						onClick={props.onDiscard}
						primary
						destructive
					/>
				</ButtonGroup>
			}>
			<p>{localizer(descriptorTableListEditDialogVetoMessage())}</p>
		</ModalNotification>
	);

	return <div>{vetoDialog}</div>;
}
