"""Service layer for persistent Projects, Conversations, and Messages."""

from fastapi import HTTPException, status

from app.auth.jwt import AuthenticatedUser
from app.repositories.conversation_repository import ConversationRepository
from app.repositories.project_repository import ProjectRepository
from app.schemas.workspace import (
    ConversationCreateRequest,
    ConversationResponse,
    ConversationUpdateRequest,
    MessageCreateRequest,
    MessageResponse,
    ProjectCreateRequest,
    ProjectResponse,
    ProjectUpdateRequest,
)

_DEFAULT_CONVERSATION_TITLE = "New Conversation"
_MAX_AUTO_TITLE_LEN = 60


def build_auto_title(content: str) -> str:
    """Derive a clean, whitespace-normalized conversation title (<= 60 chars)."""
    normalized = " ".join(content.split())
    if not normalized:
        return _DEFAULT_CONVERSATION_TITLE
    if len(normalized) <= _MAX_AUTO_TITLE_LEN:
        return normalized

    cutoff = normalized[: _MAX_AUTO_TITLE_LEN - 3]
    if " " in cutoff:
        word_safe = cutoff.rsplit(" ", 1)[0].strip()
        if len(word_safe) >= 12:
            return f"{word_safe}..."
    return f"{cutoff.rstrip()}..."


class WorkspaceService:
    """Orchestrates project CRUD, conversation CRUD, and message persistence."""

    def __init__(
        self,
        *,
        project_repository: ProjectRepository | None = None,
        conversation_repository: ConversationRepository | None = None,
    ) -> None:
        self._project_repo = project_repository or ProjectRepository()
        self._conv_repo = conversation_repository or ConversationRepository()

    @staticmethod
    def _not_found(code: str, message: str) -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": code, "message": message}},
        )

    # ------------------------------------------------------------------
    # Projects
    # ------------------------------------------------------------------

    async def list_projects(self, user: AuthenticatedUser) -> list[ProjectResponse]:
        rows = await self._project_repo.list_projects(user.id, user.access_token)
        return [ProjectResponse.model_validate(r) for r in rows]

    async def create_project(
        self, user: AuthenticatedUser, request: ProjectCreateRequest
    ) -> ProjectResponse:
        row = await self._project_repo.create_project(
            user.id, user.access_token, request.model_dump()
        )
        if not row:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "project_create_failed",
                        "message": "Failed to create project.",
                    }
                },
            )
        return ProjectResponse.model_validate(row)

    async def update_project(
        self,
        user: AuthenticatedUser,
        project_id: str,
        request: ProjectUpdateRequest,
    ) -> ProjectResponse:
        updates = request.model_dump(exclude_unset=True)
        if "name" in updates and updates["name"] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail={
                    "error": {
                        "code": "invalid_project_name",
                        "message": "Project name cannot be null.",
                    }
                },
            )
        row = await self._project_repo.update_project(
            project_id, user.access_token, updates
        )
        if not row:
            raise self._not_found("project_not_found", "Project not found.")
        return ProjectResponse.model_validate(row)

    async def delete_project(
        self, user: AuthenticatedUser, project_id: str
    ) -> None:
        deleted = await self._project_repo.delete_project(
            project_id, user.access_token
        )
        if not deleted:
            raise self._not_found("project_not_found", "Project not found.")

    # ------------------------------------------------------------------
    # Conversations
    # ------------------------------------------------------------------

    async def list_conversations(
        self,
        user: AuthenticatedUser,
        *,
        project_id: str | None = None,
        search: str | None = None,
        limit: int = 50,
    ) -> list[ConversationResponse]:
        rows = await self._conv_repo.list_conversations(
            user.id,
            user.access_token,
            project_id=project_id,
            search=search,
            limit=limit,
        )
        return [ConversationResponse.model_validate(r) for r in rows]

    async def create_conversation(
        self, user: AuthenticatedUser, request: ConversationCreateRequest
    ) -> ConversationResponse:
        if request.project_id is not None:
            project = await self._project_repo.get_project(
                request.project_id, user.access_token
            )
            if not project:
                raise self._not_found("project_not_found", "Project not found.")

        row = await self._conv_repo.create_conversation(
            user.id, user.access_token, request.model_dump()
        )
        if not row:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "conversation_create_failed",
                        "message": "Failed to create conversation.",
                    }
                },
            )
        return ConversationResponse.model_validate(row)

    async def get_conversation(
        self, user: AuthenticatedUser, conversation_id: str
    ) -> ConversationResponse:
        row = await self._conv_repo.get_conversation(
            conversation_id, user.access_token
        )
        if not row:
            raise self._not_found(
                "conversation_not_found", "Conversation not found."
            )
        return ConversationResponse.model_validate(row)

    async def update_conversation(
        self,
        user: AuthenticatedUser,
        conversation_id: str,
        request: ConversationUpdateRequest,
    ) -> ConversationResponse:
        updates = request.model_dump(exclude_unset=True)
        if "title" in updates and updates["title"] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail={
                    "error": {
                        "code": "invalid_conversation_title",
                        "message": "Conversation title cannot be null.",
                    }
                },
            )

        if "project_id" in request.model_fields_set:
            if request.project_id is not None:
                project = await self._project_repo.get_project(
                    request.project_id, user.access_token
                )
                if not project:
                    raise self._not_found("project_not_found", "Project not found.")
            updates["project_id"] = request.project_id

        row = await self._conv_repo.update_conversation(
            conversation_id, user.access_token, updates
        )
        if not row:
            raise self._not_found(
                "conversation_not_found", "Conversation not found."
            )
        return ConversationResponse.model_validate(row)

    async def delete_conversation(
        self, user: AuthenticatedUser, conversation_id: str
    ) -> None:
        deleted = await self._conv_repo.delete_conversation(
            conversation_id, user.access_token
        )
        if not deleted:
            raise self._not_found(
                "conversation_not_found", "Conversation not found."
            )

    # ------------------------------------------------------------------
    # Messages
    # ------------------------------------------------------------------

    async def list_messages(
        self, user: AuthenticatedUser, conversation_id: str
    ) -> list[MessageResponse]:
        conversation = await self._conv_repo.get_conversation(
            conversation_id, user.access_token
        )
        if not conversation:
            raise self._not_found(
                "conversation_not_found", "Conversation not found."
            )
        rows = await self._conv_repo.list_messages(
            conversation_id, user.access_token
        )
        return [MessageResponse.model_validate(r) for r in rows]

    async def create_message(
        self,
        user: AuthenticatedUser,
        conversation_id: str,
        request: MessageCreateRequest,
    ) -> MessageResponse:
        conversation = await self._conv_repo.get_conversation(
            conversation_id, user.access_token
        )
        if not conversation:
            raise self._not_found(
                "conversation_not_found", "Conversation not found."
            )

        msg_row = await self._conv_repo.create_message(
            conversation_id,
            user.id,
            user.access_token,
            request.model_dump(),
        )
        if not msg_row:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "message_create_failed",
                        "message": "Failed to save message.",
                    }
                },
            )

        auto_title: str | None = None
        if (
            request.role == "user"
            and conversation.get("title") == _DEFAULT_CONVERSATION_TITLE
        ):
            auto_title = build_auto_title(request.content)

        active_model_id: str | None = None
        if request.role == "assistant" and request.model_id:
            active_model_id = request.model_id

        await self._conv_repo.touch_conversation(
            conversation_id,
            user.access_token,
            active_model_id=active_model_id,
            title=auto_title,
        )

        return MessageResponse.model_validate(msg_row)
