// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React, { useContext } from "react";
import { useSelector } from "react-redux";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { JsonRpc2Response, type JsonRpc2ResponseError } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { Relationship } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import { localizableFromLocalizationTreeMap } from "@com.mgmtp.a12.utils/utils-localization";
import type { Localizer } from "@com.mgmtp.a12.utils/utils-localization";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import { Icon, List, MessageBox, TextOutput } from "@com.mgmtp.a12.widgets/widgets-core";

import { DEFAULT_TRANSLATIONS, RESOURCE_KEYS } from "../languages/index.js";

/** @internal */
export function ErrorPanel({ activityId }: { activityId: string }): React.ReactNode {
	const activityError = useSelector(ActivitySelectors.error(activityId));

	if (!activityError) {
		return null;
	}

	if (activityError.errorCode === "INTERNAL_CLIENT_ERROR") {
		return <MessageBox variant="error" label={activityError.message} icon={<Icon>error</Icon>} />;
	} else if (Relationship.Error.UnexpectedError.isInstance(activityError)) {
		return <UnexpectedErrorBox detail={(activityError as Relationship.Error.UnexpectedError).message} />;
	} else if (activityError.errorCode === "SAVING_FAILED_ERROR") {
		const serverErrors = toServerErrors(activityError.content);

		if (serverErrors.length > 0) {
			return <ServerErrorPanel serverErrors={serverErrors} />;
		}

		return isReportable(activityError.content) ? (
			<UnexpectedErrorBox detail={toCauseDetail(activityError.content)} />
		) : null;
	} else if (Relationship.Error.ServerError.isInstance(activityError)) {
		return <ServerErrorPanel serverErrors={(activityError as Relationship.Error.ServerError).errors} />;
	} else {
		return isReportable(activityError) ? <UnexpectedErrorBox detail={toCauseDetail(activityError)} /> : null;
	}
}

function isReportable(value: unknown): boolean {
	if (value === undefined || value === null) {
		return false;
	}

	if (value instanceof Error) {
		return true;
	}

	if (Array.isArray(value)) {
		return value.length > 0;
	}

	if (typeof value === "object") {
		return Object.keys(value).length > 0;
	}

	return false;
}

function toCauseDetail(value: unknown): string | undefined {
	if (value instanceof Error) {
		return value.message;
	}

	return undefined;
}

function UnexpectedErrorBox({ detail }: { detail?: string }): React.ReactNode {
	const { localizer } = useContext(LocalizerContext);
	const title = localizer(
		localizableFromLocalizationTreeMap(RESOURCE_KEYS.crud.error.unexpected.title, DEFAULT_TRANSLATIONS)
	);
	const description = localizer(
		localizableFromLocalizationTreeMap(RESOURCE_KEYS.crud.error.unexpected.description, DEFAULT_TRANSLATIONS)
	);

	return (
		<MessageBox variant="error" icon={<Icon>error</Icon>} label={title}>
			<TextOutput label={description}>{detail}</TextOutput>
		</MessageBox>
	);
}

/** @internal */
export function toServerErrors(content: unknown): JsonRpc2ResponseError[] {
	const candidates = Array.isArray(content) ? content : [content];

	return candidates.filter(JsonRpc2Response.error.isInstance);
}

function toServerErrorMessage(error: JsonRpc2ResponseError): string {
	return error.error.message;
}

function isNonEmptyMessage(message: string): boolean {
	return message.length > 0;
}

function toServerDetailText(serverErrors: JsonRpc2ResponseError[]): string | undefined {
	const messages = [...new Set(serverErrors.map(toServerErrorMessage).filter(isNonEmptyMessage))];

	return messages.length > 0 ? messages.join(" ") : undefined;
}

function ServerErrorPanel({ serverErrors }: { serverErrors: JsonRpc2ResponseError[] }): React.ReactNode {
	const { localizer, locale } = useContext(LocalizerContext);
	const allErrors = serverErrors.map((x) => x.error.data).filter(JsonRpc2Response.Exception.isInstance);
	const errors = allErrors.filter((error) => error.level === "ERROR");
	const warnings = allErrors.filter((error) => error.level === "WARNING");
	const infos = allErrors.filter((error) => error.level === "INFO" || error.level === "DEBUG");
	const messageBoxes: React.ReactNode[] = [];

	if (errors.length > 0) {
		messageBoxes.push(<ServerErrorBox type="error" exceptions={errors} key="error" />);
	}

	if (warnings.length > 0) {
		messageBoxes.push(<ServerErrorBox type="warning" exceptions={warnings} key="warning" />);
	}

	if (infos.length > 0) {
		messageBoxes.push(<ServerErrorBox type="info" exceptions={infos} key="info" />);
	}

	if (messageBoxes.length > 0) {
		return <>{messageBoxes}</>;
	}

	const text = toServerDetailText(serverErrors);

	return text === undefined ? (
		<UnexpectedErrorBox />
	) : (
		<UnexpectedErrorBox
			detail={localizer({
				key: RESOURCE_KEYS.crud.error.unexpected.detail,
				defaults: { [locale.language]: text }
			})}
		/>
	);
}

function ServerErrorBox({
	exceptions,
	type
}: {
	exceptions: JsonRpc2Response.Exception[];
	type: "error" | "warning" | "info";
}): React.ReactNode {
	const { localizer, locale } = useContext(LocalizerContext);
	const messages = exceptions.map(convertToMessage(localizer, locale.language));
	let content: React.ReactNode;
	let label: React.ReactNode | string | undefined;

	if (messages.length === 1) {
		label = messages[0];
		content = null;
	} else {
		label = type[0].toUpperCase() + type.substring(1);
		content = (
			<List>
				{messages.map((message, index) => (
					<List.Item text={message} key={index} />
				))}
			</List>
		);
	}

	return (
		<MessageBox label={label} variant={type} icon={<Icon>error</Icon>}>
			{content}
		</MessageBox>
	);
}

const convertToMessage = (localizer: Localizer, language: string) => (error: JsonRpc2Response.Exception) => {
	const title = localizer({ key: error.title.key, defaults: { [language]: error.title.default } });
	const description = localizer({
		key: error.description.key,
		defaults: { [language]: error.description.default }
	});

	return <TextOutput label={title}>{description}</TextOutput>;
};
