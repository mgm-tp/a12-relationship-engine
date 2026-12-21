// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import React, { useContext } from "react";

import {
	Commands,
	DataSelectors,
	Events,
	UiStateSelectors,
	type FormModel
} from "@com.mgmtp.a12.formengine/formengine-core";
import {
	type DocumentModel,
	type IGeneratedCodeAccessor
} from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react/lib/main/index.js";
import { addPrefix, ModalOverlay } from "@com.mgmtp.a12.widgets/widgets-core";

import { StandaloneFormEngine } from "./StandaloneFormEngine.js";

export interface FormEngineModalProps {
	readonly formModel: FormModel;
	readonly documentModel: DocumentModel;
	readonly validatorProvider: IGeneratedCodeAccessor;
	readonly document: object;
	readonly readonly?: boolean;
	onCancel(): void;
	onSubmit(documentJson: object): void;
}

/**
 * @internal
 *
 * This Form Engine Modal opens a complete "vanilla" Form Engine - detached from
 * the store. This is only a temporary solution.
 *
 * The concept of opening a modal dialog shall be changed to opening a
 * sub-activity instead. (ticket currently unknown).
 *
 * When doing so, the Form Engine should also be connected to the store.
 */
function FormEngineModal(props: FormEngineModalProps): React.ReactNode {
	const { locale } = useContext(LocalizerContext);

	return (
		<ModalOverlay onClose={props.onCancel} closeOnEsc closeOnOutsideClick>
			<div className={addPrefix("-u-height-full -u-width-full")}>
				<StandaloneFormEngine
					documentModel={props.documentModel}
					validatorProvider={props.validatorProvider}
					formModel={props.formModel}
					state={{
						locale,
						document: props.document,
						readonly: props.readonly
					}}
					additionalMiddlewares={[
						(api) => (next) => (action) => {
							const result = next(action);
							if (Events.eventButton.match(action)) {
								const eventName = action.payload.name;
								if (eventName === "event_cancel") {
									props.onCancel();
								} else if (eventName === "event_submit" || eventName === "event_save") {
									api.dispatch(Commands.validateFull());
									const messages = UiStateSelectors.messages()(api.getState());
									if (Object.keys(messages).length === 0) {
										const document = DataSelectors.document()(api.getState());
										props.onSubmit(document);
									}
								}
							}
							return result;
						}
					]}
				/>
			</div>
		</ModalOverlay>
	);
}

export default FormEngineModal as React.ComponentType<FormEngineModalProps>;
