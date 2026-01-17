import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { Client, GatewayIntentBits, Events, TextChannel, ForumChannel, ChannelType, PermissionFlagsBits, ColorResolvable } from "discord.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

// Configuration parsing
let config: any = {};

// Read configuration from environment variables
if (process.env.DISCORD_TOKEN) {
    config.DISCORD_TOKEN = process.env.DISCORD_TOKEN;
    console.log("Config loaded from environment variables. Discord token available:", !!config.DISCORD_TOKEN);
    if (config.DISCORD_TOKEN) {
        console.log("Token length:", config.DISCORD_TOKEN.length);
    }
} else {
    // Try to parse configuration from command line arguments (for backward compatibility)
    const configArgIndex = process.argv.indexOf('--config');
    if (configArgIndex !== -1 && configArgIndex < process.argv.length - 1) {
        try {
            let configStr = process.argv[configArgIndex + 1];
            
            // Print raw configuration string for debugging
            console.log("Raw config string:", configStr);
            
            // Try to parse JSON
            config = JSON.parse(configStr);
            console.log("Config parsed successfully. Discord token available:", !!config.DISCORD_TOKEN);
            
            if (config.DISCORD_TOKEN) {
                console.log("Token length:", config.DISCORD_TOKEN.length);
            }
        } catch (error) {
            console.error("Failed to parse config argument:", error);
            console.error("Raw config argument:", process.argv[configArgIndex + 1]);
            
            // Try to read arguments directly (for debugging)
            console.log("All arguments:", process.argv);
        }
    } else {
        console.warn("No config found in environment variables or command line arguments");
        console.log("All arguments:", process.argv);
    }
}

// Create Discord client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

// Create an MCP server
const server = new Server(
  {
    name: "MCP-Discord",
    version: "1.0.0"
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

const DiscordLoginSchema = z.object({
    random_string: z.string().optional()
});

const SendMessageSchema = z.object({
    channelId: z.string(),
    message: z.string()
});

const GetForumChannelsSchema = z.object({
    guildId: z.string()
});

const CreateForumPostSchema = z.object({
    forumChannelId: z.string(),
    title: z.string(),
    content: z.string(),
    tags: z.array(z.string()).optional()
});

const GetForumPostSchema = z.object({
    threadId: z.string()
});

const ReplyToForumSchema = z.object({
    threadId: z.string(),
    message: z.string()
});

const CreateTextChannelSchema = z.object({
    guildId: z.string(),
    channelName: z.string(),
    topic: z.string().optional()
});

const DeleteChannelSchema = z.object({
    channelId: z.string(),
    reason: z.string().optional()
});

const ReadMessagesSchema = z.object({
    channelId: z.string(),
    limit: z.number().min(1).max(100).optional().default(50)
});

const GetServerInfoSchema = z.object({
    guildId: z.string()
});

const AddReactionSchema = z.object({
    channelId: z.string(),
    messageId: z.string(),
    emoji: z.string()
});

const AddMultipleReactionsSchema = z.object({
    channelId: z.string(),
    messageId: z.string(),
    emojis: z.array(z.string())
});

const RemoveReactionSchema = z.object({
    channelId: z.string(),
    messageId: z.string(),
    emoji: z.string(),
    userId: z.string().optional()
});

const DeleteForumPostSchema = z.object({
    threadId: z.string(),
    reason: z.string().optional()
});

const DeleteMessageSchema = z.object({
    channelId: z.string(),
    messageId: z.string(),
    reason: z.string().optional()
});

const CreateWebhookSchema = z.object({
    channelId: z.string(),
    name: z.string(),
    avatar: z.string().optional(),
    reason: z.string().optional()
});

const SendWebhookMessageSchema = z.object({
    webhookId: z.string(),
    webhookToken: z.string(),
    content: z.string(),
    username: z.string().optional(),
    avatarURL: z.string().optional(),
    threadId: z.string().optional()
});

const EditWebhookSchema = z.object({
    webhookId: z.string(),
    webhookToken: z.string().optional(),
    name: z.string().optional(),
    avatar: z.string().optional(),
    channelId: z.string().optional(),
    reason: z.string().optional()
});

const DeleteWebhookSchema = z.object({
    webhookId: z.string(),
    webhookToken: z.string().optional(),
    reason: z.string().optional()
});

// === NEW SCHEMAS FOR ROLES, CATEGORIES, VOICE CHANNELS ===

const ListRolesSchema = z.object({
    guildId: z.string()
});

const CreateRoleSchema = z.object({
    guildId: z.string(),
    name: z.string(),
    color: z.string().optional(),
    hoist: z.boolean().optional(),
    mentionable: z.boolean().optional(),
    reason: z.string().optional()
});

const EditRoleSchema = z.object({
    guildId: z.string(),
    roleId: z.string(),
    name: z.string().optional(),
    color: z.string().optional(),
    hoist: z.boolean().optional(),
    mentionable: z.boolean().optional(),
    reason: z.string().optional()
});

const DeleteRoleSchema = z.object({
    guildId: z.string(),
    roleId: z.string(),
    reason: z.string().optional()
});

const AssignRoleSchema = z.object({
    guildId: z.string(),
    userId: z.string(),
    roleId: z.string(),
    reason: z.string().optional()
});

const RemoveRoleSchema = z.object({
    guildId: z.string(),
    userId: z.string(),
    roleId: z.string(),
    reason: z.string().optional()
});

const CreateCategorySchema = z.object({
    guildId: z.string(),
    name: z.string(),
    reason: z.string().optional()
});

const ListChannelsSchema = z.object({
    guildId: z.string()
});

const CreateVoiceChannelSchema = z.object({
    guildId: z.string(),
    name: z.string(),
    categoryId: z.string().optional(),
    userLimit: z.number().optional(),
    bitrate: z.number().optional(),
    reason: z.string().optional()
});

const MoveChannelToCategorySchema = z.object({
    channelId: z.string(),
    categoryId: z.string().nullable(),
    reason: z.string().optional()
});

// === ADDITIONAL SCHEMAS FOR COMPLETE SERVER SETUP ===

const SetChannelPermissionsSchema = z.object({
    channelId: z.string(),
    targetId: z.string(),
    targetType: z.enum(["role", "member"]),
    allow: z.array(z.string()).optional(),
    deny: z.array(z.string()).optional(),
    reason: z.string().optional()
});

const EditChannelSchema = z.object({
    channelId: z.string(),
    name: z.string().optional(),
    topic: z.string().optional(),
    nsfw: z.boolean().optional(),
    slowmode: z.number().optional(),
    position: z.number().optional(),
    reason: z.string().optional()
});

const CreateAnnouncementChannelSchema = z.object({
    guildId: z.string(),
    name: z.string(),
    topic: z.string().optional(),
    categoryId: z.string().optional(),
    reason: z.string().optional()
});

const EditServerSchema = z.object({
    guildId: z.string(),
    name: z.string().optional(),
    description: z.string().optional(),
    verificationLevel: z.number().optional(),
    defaultNotifications: z.number().optional(),
    reason: z.string().optional()
});

const CreateInviteSchema = z.object({
    channelId: z.string(),
    maxAge: z.number().optional(),
    maxUses: z.number().optional(),
    temporary: z.boolean().optional(),
    unique: z.boolean().optional(),
    reason: z.string().optional()
});

const ListInvitesSchema = z.object({
    guildId: z.string()
});

const CreateEmojiSchema = z.object({
    guildId: z.string(),
    name: z.string(),
    imageUrl: z.string(),
    roles: z.array(z.string()).optional(),
    reason: z.string().optional()
});

const ListEmojisSchema = z.object({
    guildId: z.string()
});

const DeleteEmojiSchema = z.object({
    guildId: z.string(),
    emojiId: z.string(),
    reason: z.string().optional()
});

const ListMembersSchema = z.object({
    guildId: z.string(),
    limit: z.number().optional()
});

const CreateThreadSchema = z.object({
    channelId: z.string(),
    name: z.string(),
    autoArchiveDuration: z.number().optional(),
    reason: z.string().optional()
});

const CreateTextChannelInCategorySchema = z.object({
    guildId: z.string(),
    name: z.string(),
    categoryId: z.string(),
    topic: z.string().optional(),
    nsfw: z.boolean().optional(),
    slowmode: z.number().optional(),
    reason: z.string().optional()
});

const DeleteInviteSchema = z.object({
    inviteCode: z.string(),
    reason: z.string().optional()
});

const KickMemberSchema = z.object({
    guildId: z.string(),
    userId: z.string(),
    reason: z.string().optional()
});

const BanMemberSchema = z.object({
    guildId: z.string(),
    userId: z.string(),
    deleteMessageSeconds: z.number().optional(),
    reason: z.string().optional()
});

const UnbanMemberSchema = z.object({
    guildId: z.string(),
    userId: z.string(),
    reason: z.string().optional()
});

const TimeoutMemberSchema = z.object({
    guildId: z.string(),
    userId: z.string(),
    duration: z.number(),
    reason: z.string().optional()
});

const SetServerIconSchema = z.object({
    guildId: z.string(),
    imageUrl: z.string(),
    reason: z.string().optional()
});

const PinMessageSchema = z.object({
    channelId: z.string(),
    messageId: z.string(),
    reason: z.string().optional()
});

const UnpinMessageSchema = z.object({
    channelId: z.string(),
    messageId: z.string(),
    reason: z.string().optional()
});

const GetPinnedMessagesSchema = z.object({
    channelId: z.string()
});

// === ADDITIONAL SCHEMAS FOR EXTENDED FUNCTIONALITY ===

const ListBansSchema = z.object({
    guildId: z.string(),
    limit: z.number().optional()
});

const BulkDeleteMessagesSchema = z.object({
    channelId: z.string(),
    messageIds: z.array(z.string()).optional(),
    count: z.number().optional()
});

const CreateScheduledEventSchema = z.object({
    guildId: z.string(),
    name: z.string(),
    description: z.string().optional(),
    scheduledStartTime: z.string(),
    scheduledEndTime: z.string().optional(),
    entityType: z.enum(["STAGE_INSTANCE", "VOICE", "EXTERNAL"]),
    channelId: z.string().optional(),
    location: z.string().optional(),
    image: z.string().optional()
});

const ListScheduledEventsSchema = z.object({
    guildId: z.string()
});

const DeleteScheduledEventSchema = z.object({
    guildId: z.string(),
    eventId: z.string()
});

const CreateStickerSchema = z.object({
    guildId: z.string(),
    name: z.string(),
    description: z.string(),
    tags: z.string(),
    fileUrl: z.string(),
    reason: z.string().optional()
});

const ListStickersSchema = z.object({
    guildId: z.string()
});

const DeleteStickerSchema = z.object({
    guildId: z.string(),
    stickerId: z.string(),
    reason: z.string().optional()
});

const CreateStageChannelSchema = z.object({
    guildId: z.string(),
    name: z.string(),
    categoryId: z.string().optional(),
    bitrate: z.number().optional(),
    reason: z.string().optional()
});

const StartStageInstanceSchema = z.object({
    channelId: z.string(),
    topic: z.string(),
    privacyLevel: z.number().optional()
});

const EndStageInstanceSchema = z.object({
    channelId: z.string()
});

const ListIntegrationsSchema = z.object({
    guildId: z.string()
});

const GetAuditLogSchema = z.object({
    guildId: z.string(),
    limit: z.number().optional(),
    actionType: z.number().optional(),
    userId: z.string().optional()
});

const MoveMemberToVoiceSchema = z.object({
    guildId: z.string(),
    userId: z.string(),
    channelId: z.string().nullable()
});

const CreateAutoModRuleSchema = z.object({
    guildId: z.string(),
    name: z.string(),
    eventType: z.number(),
    triggerType: z.number(),
    triggerMetadata: z.object({
        keywordFilter: z.array(z.string()).optional(),
        regexPatterns: z.array(z.string()).optional(),
        presets: z.array(z.number()).optional(),
        allowList: z.array(z.string()).optional(),
        mentionTotalLimit: z.number().optional()
    }).optional(),
    actions: z.array(z.object({
        type: z.number(),
        metadata: z.object({
            channelId: z.string().optional(),
            durationSeconds: z.number().optional(),
            customMessage: z.string().optional()
        }).optional()
    })),
    enabled: z.boolean().optional(),
    exemptRoles: z.array(z.string()).optional(),
    exemptChannels: z.array(z.string()).optional(),
    reason: z.string().optional()
});

const ListAutoModRulesSchema = z.object({
    guildId: z.string()
});

const DeleteAutoModRuleSchema = z.object({
    guildId: z.string(),
    ruleId: z.string(),
    reason: z.string().optional()
});

const SetUserNicknameSchema = z.object({
    guildId: z.string(),
    userId: z.string(),
    nickname: z.string().nullable(),
    reason: z.string().optional()
});

const GetUserInfoSchema = z.object({
    userId: z.string()
});

const SendDirectMessageSchema = z.object({
    userId: z.string(),
    message: z.string()
});

const CrosspostMessageSchema = z.object({
    channelId: z.string(),
    messageId: z.string()
});

// Set up the tool list
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "test",
        description: "A simple test tool to verify the MCP server is working correctly",
        inputSchema: {
          type: "object"
        }
      },
      {
        name: "discord_login",
        description: "Logs in to Discord using the configured token",
        inputSchema: {
          type: "object",
          properties: {
            random_string: { type: "string" }
          },
          required: []
        }
      },
      {
        name: "discord_send",
        description: "Sends a message to a specified Discord text channel",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            message: { type: "string" }
          },
          required: ["channelId", "message"]
        }
      },
      {
        name: "discord_get_forum_channels",
        description: "Lists all forum channels in a specified Discord server (guild)",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_create_forum_post",
        description: "Creates a new post in a Discord forum channel with optional tags",
        inputSchema: {
          type: "object",
          properties: {
            forumChannelId: { type: "string" },
            title: { type: "string" },
            content: { type: "string" },
            tags: { 
              type: "array",
              items: { type: "string" }
            }
          },
          required: ["forumChannelId", "title", "content"]
        }
      },
      {
        name: "discord_get_forum_post",
        description: "Retrieves details about a forum post including its messages",
        inputSchema: {
          type: "object",
          properties: {
            threadId: { type: "string" }
          },
          required: ["threadId"]
        }
      },
      {
        name: "discord_reply_to_forum",
        description: "Adds a reply to an existing forum post or thread",
        inputSchema: {
          type: "object",
          properties: {
            threadId: { type: "string" },
            message: { type: "string" }
          },
          required: ["threadId", "message"]
        }
      },
      {
        name: "discord_create_text_channel",
        description: "Creates a new text channel in a Discord server with an optional topic",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            channelName: { type: "string" },
            topic: { type: "string" }
          },
          required: ["guildId", "channelName"]
        }
      },
      {
        name: "discord_delete_channel",
        description: "Deletes a Discord channel with an optional reason",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["channelId"]
        }
      },
      {
        name: "discord_read_messages",
        description: "Retrieves messages from a Discord text channel with a configurable limit",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            limit: {
              type: "number",
              minimum: 1,
              maximum: 100,
              default: 50
            }
          },
          required: ["channelId"]
        }
      },
      {
        name: "discord_get_server_info",
        description: "Retrieves detailed information about a Discord server including channels and member count",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_add_reaction",
        description: "Adds an emoji reaction to a specific Discord message",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            messageId: { type: "string" },
            emoji: { type: "string" }
          },
          required: ["channelId", "messageId", "emoji"]
        }
      },
      {
        name: "discord_add_multiple_reactions",
        description: "Adds multiple emoji reactions to a Discord message at once",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            messageId: { type: "string" },
            emojis: {
              type: "array",
              items: { type: "string" }
            }
          },
          required: ["channelId", "messageId", "emojis"]
        }
      },
      {
        name: "discord_remove_reaction",
        description: "Removes a specific emoji reaction from a Discord message",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            messageId: { type: "string" },
            emoji: { type: "string" },
            userId: { type: "string" }
          },
          required: ["channelId", "messageId", "emoji"]
        }
      },
      {
        name: "discord_delete_forum_post",
        description: "Deletes a forum post or thread with an optional reason",
        inputSchema: {
          type: "object",
          properties: {
            threadId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["threadId"]
        }
      },
      {
        name: "discord_delete_message",
        description: "Deletes a specific message from a Discord text channel",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            messageId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["channelId", "messageId"]
        }
      },
      {
        name: "discord_create_webhook",
        description: "Creates a new webhook for a Discord channel",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            name: { type: "string" },
            avatar: { type: "string" },
            reason: { type: "string" }
          },
          required: ["channelId", "name"]
        }
      },
      {
        name: "discord_send_webhook_message",
        description: "Sends a message to a Discord channel using a webhook",
        inputSchema: {
          type: "object",
          properties: {
            webhookId: { type: "string" },
            webhookToken: { type: "string" },
            content: { type: "string" },
            username: { type: "string" },
            avatarURL: { type: "string" },
            threadId: { type: "string" }
          },
          required: ["webhookId", "webhookToken", "content"]
        }
      },
      {
        name: "discord_edit_webhook",
        description: "Edits an existing webhook for a Discord channel",
        inputSchema: {
          type: "object",
          properties: {
            webhookId: { type: "string" },
            webhookToken: { type: "string" },
            name: { type: "string" },
            avatar: { type: "string" },
            channelId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["webhookId"]
        }
      },
      {
        name: "discord_delete_webhook",
        description: "Deletes an existing webhook for a Discord channel",
        inputSchema: {
          type: "object",
          properties: {
            webhookId: { type: "string" },
            webhookToken: { type: "string" },
            reason: { type: "string" }
          },
          required: ["webhookId"]
        }
      },
      // === NEW TOOLS FOR ROLES ===
      {
        name: "discord_list_roles",
        description: "Lists all roles in a Discord server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_create_role",
        description: "Creates a new role in a Discord server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            color: { type: "string", description: "Hex color code (e.g., #FF0000)" },
            hoist: { type: "boolean", description: "Display role separately in member list" },
            mentionable: { type: "boolean", description: "Allow anyone to @mention this role" },
            reason: { type: "string" }
          },
          required: ["guildId", "name"]
        }
      },
      {
        name: "discord_edit_role",
        description: "Edits an existing role in a Discord server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            roleId: { type: "string" },
            name: { type: "string" },
            color: { type: "string" },
            hoist: { type: "boolean" },
            mentionable: { type: "boolean" },
            reason: { type: "string" }
          },
          required: ["guildId", "roleId"]
        }
      },
      {
        name: "discord_delete_role",
        description: "Deletes a role from a Discord server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            roleId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "roleId"]
        }
      },
      {
        name: "discord_assign_role",
        description: "Assigns a role to a user in a Discord server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            userId: { type: "string" },
            roleId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "userId", "roleId"]
        }
      },
      {
        name: "discord_remove_role",
        description: "Removes a role from a user in a Discord server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            userId: { type: "string" },
            roleId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "userId", "roleId"]
        }
      },
      // === NEW TOOLS FOR CATEGORIES AND CHANNELS ===
      {
        name: "discord_create_category",
        description: "Creates a new category (channel group) in a Discord server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "name"]
        }
      },
      {
        name: "discord_list_channels",
        description: "Lists all channels in a Discord server organized by category",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_create_voice_channel",
        description: "Creates a new voice channel in a Discord server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            categoryId: { type: "string", description: "Parent category ID" },
            userLimit: { type: "number", description: "Max users (0 = unlimited)" },
            bitrate: { type: "number", description: "Audio bitrate in bits" },
            reason: { type: "string" }
          },
          required: ["guildId", "name"]
        }
      },
      {
        name: "discord_move_channel_to_category",
        description: "Moves a channel to a different category",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            categoryId: { type: "string", description: "Target category ID (null to remove from category)" },
            reason: { type: "string" }
          },
          required: ["channelId", "categoryId"]
        }
      },
      // === ADDITIONAL TOOLS FOR COMPLETE SERVER SETUP ===
      {
        name: "discord_set_channel_permissions",
        description: "Sets permission overwrites for a role or member on a channel",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            targetId: { type: "string", description: "Role ID or User ID" },
            targetType: { type: "string", enum: ["role", "member"] },
            allow: { type: "array", items: { type: "string" }, description: "Permissions to allow (e.g., ViewChannel, SendMessages, Connect)" },
            deny: { type: "array", items: { type: "string" }, description: "Permissions to deny" },
            reason: { type: "string" }
          },
          required: ["channelId", "targetId", "targetType"]
        }
      },
      {
        name: "discord_edit_channel",
        description: "Edits a channel's settings (name, topic, slowmode, nsfw, position)",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            name: { type: "string" },
            topic: { type: "string" },
            nsfw: { type: "boolean" },
            slowmode: { type: "number", description: "Slowmode in seconds (0 to disable)" },
            position: { type: "number" },
            reason: { type: "string" }
          },
          required: ["channelId"]
        }
      },
      {
        name: "discord_create_text_channel_in_category",
        description: "Creates a text channel directly in a category",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            categoryId: { type: "string" },
            topic: { type: "string" },
            nsfw: { type: "boolean" },
            slowmode: { type: "number" },
            reason: { type: "string" }
          },
          required: ["guildId", "name", "categoryId"]
        }
      },
      {
        name: "discord_create_announcement_channel",
        description: "Creates an announcement/news channel for server updates",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            topic: { type: "string" },
            categoryId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "name"]
        }
      },
      {
        name: "discord_edit_server",
        description: "Edits server settings (name, description, verification level)",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            description: { type: "string" },
            verificationLevel: { type: "number", description: "0=None, 1=Low, 2=Medium, 3=High, 4=Highest" },
            defaultNotifications: { type: "number", description: "0=All, 1=Mentions only" },
            reason: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_set_server_icon",
        description: "Sets the server icon from a URL",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            imageUrl: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "imageUrl"]
        }
      },
      {
        name: "discord_create_invite",
        description: "Creates an invite link for a channel",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            maxAge: { type: "number", description: "Seconds until expiry (0 = never)" },
            maxUses: { type: "number", description: "Max uses (0 = unlimited)" },
            temporary: { type: "boolean", description: "Kick when they disconnect" },
            unique: { type: "boolean", description: "Create new invite even if one exists" },
            reason: { type: "string" }
          },
          required: ["channelId"]
        }
      },
      {
        name: "discord_list_invites",
        description: "Lists all invites for a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_delete_invite",
        description: "Deletes an invite by its code",
        inputSchema: {
          type: "object",
          properties: {
            inviteCode: { type: "string" },
            reason: { type: "string" }
          },
          required: ["inviteCode"]
        }
      },
      {
        name: "discord_create_emoji",
        description: "Creates a custom emoji from an image URL",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            imageUrl: { type: "string" },
            roles: { type: "array", items: { type: "string" }, description: "Role IDs that can use this emoji" },
            reason: { type: "string" }
          },
          required: ["guildId", "name", "imageUrl"]
        }
      },
      {
        name: "discord_list_emojis",
        description: "Lists all custom emojis in a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_delete_emoji",
        description: "Deletes a custom emoji",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            emojiId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "emojiId"]
        }
      },
      {
        name: "discord_list_members",
        description: "Lists members in a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            limit: { type: "number", description: "Max members to fetch (default 100)" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_kick_member",
        description: "Kicks a member from the server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            userId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "userId"]
        }
      },
      {
        name: "discord_ban_member",
        description: "Bans a member from the server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            userId: { type: "string" },
            deleteMessageSeconds: { type: "number", description: "Delete messages from last X seconds" },
            reason: { type: "string" }
          },
          required: ["guildId", "userId"]
        }
      },
      {
        name: "discord_unban_member",
        description: "Unbans a member from the server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            userId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "userId"]
        }
      },
      {
        name: "discord_timeout_member",
        description: "Timeouts (mutes) a member for a duration",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            userId: { type: "string" },
            duration: { type: "number", description: "Duration in seconds (max 28 days)" },
            reason: { type: "string" }
          },
          required: ["guildId", "userId", "duration"]
        }
      },
      {
        name: "discord_create_thread",
        description: "Creates a thread in a text channel",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            name: { type: "string" },
            autoArchiveDuration: { type: "number", description: "Minutes: 60, 1440, 4320, 10080" },
            reason: { type: "string" }
          },
          required: ["channelId", "name"]
        }
      },
      {
        name: "discord_pin_message",
        description: "Pins a message in a channel",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            messageId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["channelId", "messageId"]
        }
      },
      {
        name: "discord_unpin_message",
        description: "Unpins a message from a channel",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            messageId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["channelId", "messageId"]
        }
      },
      {
        name: "discord_get_pinned_messages",
        description: "Gets all pinned messages in a channel",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" }
          },
          required: ["channelId"]
        }
      },
      // === EXTENDED FUNCTIONALITY ===
      {
        name: "discord_list_bans",
        description: "Lists all banned users in a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            limit: { type: "number" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_bulk_delete_messages",
        description: "Deletes multiple messages at once (max 100, messages must be < 14 days old)",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            messageIds: { type: "array", items: { type: "string" }, description: "Specific message IDs to delete" },
            count: { type: "number", description: "Or delete last N messages (2-100)" }
          },
          required: ["channelId"]
        }
      },
      {
        name: "discord_create_scheduled_event",
        description: "Creates a scheduled event in a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            description: { type: "string" },
            scheduledStartTime: { type: "string", description: "ISO 8601 timestamp" },
            scheduledEndTime: { type: "string", description: "ISO 8601 timestamp (required for EXTERNAL)" },
            entityType: { type: "string", enum: ["STAGE_INSTANCE", "VOICE", "EXTERNAL"] },
            channelId: { type: "string", description: "Required for STAGE_INSTANCE/VOICE" },
            location: { type: "string", description: "Required for EXTERNAL events" },
            image: { type: "string", description: "Cover image URL" }
          },
          required: ["guildId", "name", "scheduledStartTime", "entityType"]
        }
      },
      {
        name: "discord_list_scheduled_events",
        description: "Lists all scheduled events in a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_delete_scheduled_event",
        description: "Deletes a scheduled event",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            eventId: { type: "string" }
          },
          required: ["guildId", "eventId"]
        }
      },
      {
        name: "discord_create_sticker",
        description: "Creates a custom sticker from an image",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            description: { type: "string" },
            tags: { type: "string", description: "Autocomplete/suggestion tags" },
            fileUrl: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "name", "description", "tags", "fileUrl"]
        }
      },
      {
        name: "discord_list_stickers",
        description: "Lists all custom stickers in a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_delete_sticker",
        description: "Deletes a custom sticker",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            stickerId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "stickerId"]
        }
      },
      {
        name: "discord_create_stage_channel",
        description: "Creates a stage channel for live audio events",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            categoryId: { type: "string" },
            bitrate: { type: "number" },
            reason: { type: "string" }
          },
          required: ["guildId", "name"]
        }
      },
      {
        name: "discord_start_stage_instance",
        description: "Starts a stage instance (live event) in a stage channel",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            topic: { type: "string" },
            privacyLevel: { type: "number", description: "2 = Guild only (default)" }
          },
          required: ["channelId", "topic"]
        }
      },
      {
        name: "discord_end_stage_instance",
        description: "Ends a stage instance",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" }
          },
          required: ["channelId"]
        }
      },
      {
        name: "discord_list_integrations",
        description: "Lists all integrations (bots, apps) in a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_get_audit_log",
        description: "Gets the audit log for a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            limit: { type: "number", description: "Max entries (1-100)" },
            actionType: { type: "number", description: "Filter by action type" },
            userId: { type: "string", description: "Filter by user who performed action" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_move_member_to_voice",
        description: "Moves a member to a different voice channel (or disconnects with null)",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            userId: { type: "string" },
            channelId: { type: "string", description: "Target voice channel ID, or null to disconnect" }
          },
          required: ["guildId", "userId", "channelId"]
        }
      },
      {
        name: "discord_create_automod_rule",
        description: "Creates an AutoMod rule for automatic moderation",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            name: { type: "string" },
            eventType: { type: "number", description: "1 = MESSAGE_SEND" },
            triggerType: { type: "number", description: "1=Keyword, 3=Spam, 4=KeywordPreset, 5=MentionSpam" },
            triggerMetadata: {
              type: "object",
              properties: {
                keywordFilter: { type: "array", items: { type: "string" } },
                regexPatterns: { type: "array", items: { type: "string" } },
                presets: { type: "array", items: { type: "number" }, description: "1=Profanity, 2=SexualContent, 3=Slurs" },
                allowList: { type: "array", items: { type: "string" } },
                mentionTotalLimit: { type: "number" }
              }
            },
            actions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: { type: "number", description: "1=BlockMessage, 2=SendAlertMessage, 3=Timeout" },
                  metadata: {
                    type: "object",
                    properties: {
                      channelId: { type: "string" },
                      durationSeconds: { type: "number" },
                      customMessage: { type: "string" }
                    }
                  }
                }
              }
            },
            enabled: { type: "boolean" },
            exemptRoles: { type: "array", items: { type: "string" } },
            exemptChannels: { type: "array", items: { type: "string" } },
            reason: { type: "string" }
          },
          required: ["guildId", "name", "eventType", "triggerType", "actions"]
        }
      },
      {
        name: "discord_list_automod_rules",
        description: "Lists all AutoMod rules in a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" }
          },
          required: ["guildId"]
        }
      },
      {
        name: "discord_delete_automod_rule",
        description: "Deletes an AutoMod rule",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            ruleId: { type: "string" },
            reason: { type: "string" }
          },
          required: ["guildId", "ruleId"]
        }
      },
      {
        name: "discord_set_user_nickname",
        description: "Sets or removes a user's nickname in a server",
        inputSchema: {
          type: "object",
          properties: {
            guildId: { type: "string" },
            userId: { type: "string" },
            nickname: { type: "string", description: "New nickname, or null to reset" },
            reason: { type: "string" }
          },
          required: ["guildId", "userId", "nickname"]
        }
      },
      {
        name: "discord_get_user_info",
        description: "Gets information about a Discord user",
        inputSchema: {
          type: "object",
          properties: {
            userId: { type: "string" }
          },
          required: ["userId"]
        }
      },
      {
        name: "discord_send_direct_message",
        description: "Sends a direct message to a user",
        inputSchema: {
          type: "object",
          properties: {
            userId: { type: "string" },
            message: { type: "string" }
          },
          required: ["userId", "message"]
        }
      },
      {
        name: "discord_crosspost_message",
        description: "Crossposts (publishes) a message from an announcement channel to following servers",
        inputSchema: {
          type: "object",
          properties: {
            channelId: { type: "string" },
            messageId: { type: "string" }
          },
          required: ["channelId", "messageId"]
        }
      }
    ]
  };
});

// Handle tool execution requests
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "test": {
        return {
          content: [{ type: "text", text: `test success` }]
        };
      }

      case "discord_login": {
        DiscordLoginSchema.parse(args);
        try {
          const token = config.DISCORD_TOKEN;
          if (!token) {
            return {
              content: [{ type: "text", text: "Discord token not found in config. Make sure the --config parameter is correctly set." }],
              isError: true
            };
          }
          
          await client.login(token);
          return {
            content: [{ type: "text", text: `Successfully logged in to Discord : ${client.user?.tag}` }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Login failed: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_send": {
        const { channelId, message } = SendMessageSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !channel.isTextBased()) {
            return {
              content: [{ type: "text", text: `Cannot find text channel ID: ${channelId}` }],
              isError: true
            };
          }

          // Ensure channel is text-based and can send messages
          if ('send' in channel) {
            await channel.send(message);
            return {
              content: [{ type: "text", text: `Message successfully sent to channel ID: ${channelId}` }]
            };
          } else {
            return {
              content: [{ type: "text", text: `This channel type does not support sending messages` }],
              isError: true
            };
          }
        } catch (error) {
          return {
            content: [{ type: "text", text: `Send message failed: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_get_forum_channels": {
        const { guildId } = GetForumChannelsSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          // Fetch all channels from the guild
          const channels = await guild.channels.fetch();
          
          // Filter to get only forum channels
          const forumChannels = channels.filter(channel => channel?.type === ChannelType.GuildForum);
          
          if (forumChannels.size === 0) {
            return {
              content: [{ type: "text", text: `No forum channels found in guild: ${guild.name}` }]
            };
          }

          // Format forum channels information
          const forumInfo = forumChannels.map(channel => ({
            id: channel.id,
            name: channel.name,
            topic: channel.topic || "No topic set"
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(forumInfo, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to fetch forum channels: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_forum_post": {
        const { forumChannelId, title, content, tags } = CreateForumPostSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(forumChannelId);
          if (!channel || channel.type !== ChannelType.GuildForum) {
            return {
              content: [{ type: "text", text: `Channel ID ${forumChannelId} is not a forum channel.` }],
              isError: true
            };
          }

          const forumChannel = channel as ForumChannel;
          
          // Get available tags in the forum
          const availableTags = forumChannel.availableTags;
          let selectedTagIds: string[] = [];
          
          // If tags are provided, find their IDs
          if (tags && tags.length > 0) {
            selectedTagIds = availableTags
              .filter(tag => tags.includes(tag.name))
              .map(tag => tag.id);
          }

          // Create the forum post
          const thread = await forumChannel.threads.create({
            name: title,
            message: {
              content: content
            },
            appliedTags: selectedTagIds.length > 0 ? selectedTagIds : undefined
          });

          return {
            content: [{ 
              type: "text", 
              text: `Successfully created forum post "${title}" with ID: ${thread.id}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create forum post: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_get_forum_post": {
        const { threadId } = GetForumPostSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const thread = await client.channels.fetch(threadId);
          if (!thread || !(thread.isThread())) {
            return {
              content: [{ type: "text", text: `Cannot find thread with ID: ${threadId}` }],
              isError: true
            };
          }

          // Get messages from the thread
          const messages = await thread.messages.fetch({ limit: 10 });
          
          const threadDetails = {
            id: thread.id,
            name: thread.name,
            parentId: thread.parentId,
            messageCount: messages.size,
            createdAt: thread.createdAt,
            messages: messages.map(msg => ({
              id: msg.id,
              content: msg.content,
              author: msg.author.tag,
              createdAt: msg.createdAt
            }))
          };

          return {
            content: [{ type: "text", text: JSON.stringify(threadDetails, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to fetch forum post: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_reply_to_forum": {
        const { threadId, message } = ReplyToForumSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const thread = await client.channels.fetch(threadId);
          if (!thread || !(thread.isThread())) {
            return {
              content: [{ type: "text", text: `Cannot find thread with ID: ${threadId}` }],
              isError: true
            };
          }

          if (!('send' in thread)) {
            return {
              content: [{ type: "text", text: `This thread does not support sending messages` }],
              isError: true
            };
          }

          // Send the reply
          const sentMessage = await thread.send(message);

          return {
            content: [{ 
              type: "text", 
              text: `Successfully replied to forum post. Message ID: ${sentMessage.id}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to reply to forum post: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_text_channel": {
        const { guildId, channelName, topic } = CreateTextChannelSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          // Create the text channel
          const channel = await guild.channels.create({
            name: channelName,
            type: ChannelType.GuildText,
            topic: topic
          });

          return {
            content: [{ 
              type: "text", 
              text: `Successfully created text channel "${channelName}" with ID: ${channel.id}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create text channel: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_delete_channel": {
        const { channelId, reason } = DeleteChannelSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId}` }],
              isError: true
            };
          }

          // Check if channel can be deleted (has delete method)
          if (!('delete' in channel)) {
            return {
              content: [{ type: "text", text: `This channel type does not support deletion or the bot lacks permissions` }],
              isError: true
            };
          }

          // Delete the channel
          await channel.delete(reason || "Channel deleted via API");

          return {
            content: [{ 
              type: "text", 
              text: `Successfully deleted channel with ID: ${channelId}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to delete channel: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_read_messages": {
        const { channelId, limit } = ReadMessagesSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId}` }],
              isError: true
            };
          }

          // Check if channel has messages (text channel, thread, etc.)
          if (!channel.isTextBased() || !('messages' in channel)) {
            return {
              content: [{ type: "text", text: `Channel type does not support reading messages` }],
              isError: true
            };
          }

          // Fetch messages
          const messages = await channel.messages.fetch({ limit });
          
          if (messages.size === 0) {
            return {
              content: [{ type: "text", text: `No messages found in channel` }]
            };
          }

          // Format messages 
          const formattedMessages = messages.map(msg => ({
            id: msg.id,
            content: msg.content,
            author: {
              id: msg.author.id,
              username: msg.author.username,
              bot: msg.author.bot
            },
            timestamp: msg.createdAt,
            attachments: msg.attachments.size,
            embeds: msg.embeds.length,
            replyTo: msg.reference ? msg.reference.messageId : null
          })).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

          return {
            content: [{ 
              type: "text", 
              text: JSON.stringify({
                channelId,
                messageCount: formattedMessages.length,
                messages: formattedMessages
              }, null, 2) 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to read messages: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_get_server_info": {
        const { guildId } = GetServerInfoSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          // Fetch additional guild data
          await guild.fetch();
          
          // Fetch channel information
          const channels = await guild.channels.fetch();
          
          // Categorize channels by type
          const channelsByType = {
            text: channels.filter(c => c?.type === ChannelType.GuildText).size,
            voice: channels.filter(c => c?.type === ChannelType.GuildVoice).size,
            category: channels.filter(c => c?.type === ChannelType.GuildCategory).size,
            forum: channels.filter(c => c?.type === ChannelType.GuildForum).size,
            announcement: channels.filter(c => c?.type === ChannelType.GuildAnnouncement).size,
            stage: channels.filter(c => c?.type === ChannelType.GuildStageVoice).size,
            total: channels.size
          };
          
          // Fetch member count
          const approximateMemberCount = guild.approximateMemberCount || "unknown";
          
          // Format guild information
          const guildInfo = {
            id: guild.id,
            name: guild.name,
            description: guild.description,
            icon: guild.iconURL(),
            owner: guild.ownerId,
            createdAt: guild.createdAt,
            memberCount: approximateMemberCount,
            channels: channelsByType,
            features: guild.features,
            premium: {
              tier: guild.premiumTier,
              subscriptions: guild.premiumSubscriptionCount
            }
          };

          return {
            content: [{ type: "text", text: JSON.stringify(guildInfo, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to fetch server info: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_add_reaction": {
        const { channelId, messageId, emoji } = AddReactionSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !channel.isTextBased() || !('messages' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find text channel with ID: ${channelId}` }],
              isError: true
            };
          }

          const message = await channel.messages.fetch(messageId);
          if (!message) {
            return {
              content: [{ type: "text", text: `Cannot find message with ID: ${messageId}` }],
              isError: true
            };
          }

          // Add the reaction
          await message.react(emoji);

          return {
            content: [{ 
              type: "text", 
              text: `Successfully added reaction ${emoji} to message ID: ${messageId}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to add reaction: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_add_multiple_reactions": {
        const { channelId, messageId, emojis } = AddMultipleReactionsSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !channel.isTextBased() || !('messages' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find text channel with ID: ${channelId}` }],
              isError: true
            };
          }

          const message = await channel.messages.fetch(messageId);
          if (!message) {
            return {
              content: [{ type: "text", text: `Cannot find message with ID: ${messageId}` }],
              isError: true
            };
          }

          // Add each reaction sequentially
          for (const emoji of emojis) {
            await message.react(emoji);
            // Small delay to prevent rate limiting
            await new Promise(resolve => setTimeout(resolve, 300));
          }

          return {
            content: [{ 
              type: "text", 
              text: `Successfully added ${emojis.length} reactions to message ID: ${messageId}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to add reactions: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_remove_reaction": {
        const { channelId, messageId, emoji, userId } = RemoveReactionSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !channel.isTextBased() || !('messages' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find text channel with ID: ${channelId}` }],
              isError: true
            };
          }

          const message = await channel.messages.fetch(messageId);
          if (!message) {
            return {
              content: [{ type: "text", text: `Cannot find message with ID: ${messageId}` }],
              isError: true
            };
          }

          // Get the reactions
          const reactions = message.reactions.cache;
          
          // Find the specific reaction
          const reaction = reactions.find(r => r.emoji.toString() === emoji || r.emoji.name === emoji);
          
          if (!reaction) {
            return {
              content: [{ type: "text", text: `Reaction ${emoji} not found on message ID: ${messageId}` }],
              isError: true
            };
          }
          
          if (userId) {
            // Remove a specific user's reaction
            await reaction.users.remove(userId);
            return {
              content: [{ 
                type: "text", 
                text: `Successfully removed reaction ${emoji} from user ID: ${userId} on message ID: ${messageId}` 
              }]
            };
          } else {
            // Remove bot's reaction
            await reaction.users.remove(client.user.id);
            return {
              content: [{ 
                type: "text", 
                text: `Successfully removed bot's reaction ${emoji} from message ID: ${messageId}` 
              }]
            };
          }
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to remove reaction: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_delete_forum_post": {
        const { threadId, reason } = DeleteForumPostSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const thread = await client.channels.fetch(threadId);
          if (!thread || !thread.isThread()) {
            return {
              content: [{ type: "text", text: `Cannot find forum post/thread with ID: ${threadId}` }],
              isError: true
            };
          }

          // Delete the forum post/thread
          await thread.delete(reason || "Forum post deleted via API");

          return {
            content: [{ 
              type: "text", 
              text: `Successfully deleted forum post/thread with ID: ${threadId}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to delete forum post: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_delete_message": {
        const { channelId, messageId, reason } = DeleteMessageSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !channel.isTextBased() || !('messages' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find text channel with ID: ${channelId}` }],
              isError: true
            };
          }

          // Fetch the message
          const message = await channel.messages.fetch(messageId);
          if (!message) {
            return {
              content: [{ type: "text", text: `Cannot find message with ID: ${messageId}` }],
              isError: true
            };
          }

          // Delete the message
          await message.delete();

          return {
            content: [{ 
              type: "text", 
              text: `Successfully deleted message with ID: ${messageId} from channel: ${channelId}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to delete message: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_webhook": {
        const { channelId, name, avatar, reason } = CreateWebhookSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !channel.isTextBased()) {
            return {
              content: [{ type: "text", text: `Cannot find text channel with ID: ${channelId}` }],
              isError: true
            };
          }

          // Check if the channel supports webhooks
          if (!('createWebhook' in channel)) {
            return {
              content: [{ type: "text", text: `Channel type does not support webhooks: ${channelId}` }],
              isError: true
            };
          }

          // Create the webhook
          const webhook = await channel.createWebhook({
            name: name,
            avatar: avatar,
            reason: reason
          });

          return {
            content: [{ 
              type: "text", 
              text: `Successfully created webhook with ID: ${webhook.id} and token: ${webhook.token}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create webhook: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_send_webhook_message": {
        const { webhookId, webhookToken, content, username, avatarURL, threadId } = SendWebhookMessageSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const webhook = await client.fetchWebhook(webhookId, webhookToken);
          if (!webhook) {
            return {
              content: [{ type: "text", text: `Cannot find webhook with ID: ${webhookId}` }],
              isError: true
            };
          }

          // Send the message
          await webhook.send({
            content: content,
            username: username,
            avatarURL: avatarURL,
            threadId: threadId
          });

          return {
            content: [{ 
              type: "text", 
              text: `Successfully sent webhook message to webhook ID: ${webhookId}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to send webhook message: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_edit_webhook": {
        const { webhookId, webhookToken, name, avatar, channelId, reason } = EditWebhookSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const webhook = await client.fetchWebhook(webhookId, webhookToken);
          if (!webhook) {
            return {
              content: [{ type: "text", text: `Cannot find webhook with ID: ${webhookId}` }],
              isError: true
            };
          }

          // Edit the webhook
          await webhook.edit({
            name: name,
            avatar: avatar,
            channel: channelId,
            reason: reason
          });

          return {
            content: [{ 
              type: "text", 
              text: `Successfully edited webhook with ID: ${webhook.id}` 
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to edit webhook: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_delete_webhook": {
        const { webhookId, webhookToken, reason } = DeleteWebhookSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const webhook = await client.fetchWebhook(webhookId, webhookToken);
          if (!webhook) {
            return {
              content: [{ type: "text", text: `Cannot find webhook with ID: ${webhookId}` }],
              isError: true
            };
          }

          // Delete the webhook
          await webhook.delete(reason || "Webhook deleted via API");

          return {
            content: [{
              type: "text",
              text: `Successfully deleted webhook with ID: ${webhook.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to delete webhook: ${error}` }],
            isError: true
          };
        }
      }

      // === NEW HANDLERS FOR ROLES ===

      case "discord_list_roles": {
        const { guildId } = ListRolesSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const roles = await guild.roles.fetch();
          const roleList = roles
            .filter(role => role.name !== "@everyone")
            .sort((a, b) => b.position - a.position)
            .map(role => ({
              id: role.id,
              name: role.name,
              color: role.hexColor,
              position: role.position,
              hoist: role.hoist,
              mentionable: role.mentionable,
              memberCount: role.members.size
            }));

          return {
            content: [{ type: "text", text: JSON.stringify(roleList, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to list roles: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_role": {
        const { guildId, name, color, hoist, mentionable, reason } = CreateRoleSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const role = await guild.roles.create({
            name,
            color: color as ColorResolvable,
            hoist: hoist ?? false,
            mentionable: mentionable ?? false,
            reason: reason || "Role created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created role "${role.name}" with ID: ${role.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create role: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_edit_role": {
        const { guildId, roleId, name, color, hoist, mentionable, reason } = EditRoleSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const role = await guild.roles.fetch(roleId);
          if (!role) {
            return {
              content: [{ type: "text", text: `Cannot find role with ID: ${roleId}` }],
              isError: true
            };
          }

          await role.edit({
            name: name ?? role.name,
            color: (color as ColorResolvable) ?? role.color,
            hoist: hoist ?? role.hoist,
            mentionable: mentionable ?? role.mentionable,
            reason: reason || "Role edited via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully edited role "${role.name}" (ID: ${role.id})`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to edit role: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_delete_role": {
        const { guildId, roleId, reason } = DeleteRoleSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const role = await guild.roles.fetch(roleId);
          if (!role) {
            return {
              content: [{ type: "text", text: `Cannot find role with ID: ${roleId}` }],
              isError: true
            };
          }

          const roleName = role.name;
          await role.delete(reason || "Role deleted via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully deleted role "${roleName}"`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to delete role: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_assign_role": {
        const { guildId, userId, roleId, reason } = AssignRoleSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const member = await guild.members.fetch(userId);
          if (!member) {
            return {
              content: [{ type: "text", text: `Cannot find member with ID: ${userId}` }],
              isError: true
            };
          }

          const role = await guild.roles.fetch(roleId);
          if (!role) {
            return {
              content: [{ type: "text", text: `Cannot find role with ID: ${roleId}` }],
              isError: true
            };
          }

          await member.roles.add(role, reason || "Role assigned via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully assigned role "${role.name}" to user ${member.user.tag}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to assign role: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_remove_role": {
        const { guildId, userId, roleId, reason } = RemoveRoleSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const member = await guild.members.fetch(userId);
          if (!member) {
            return {
              content: [{ type: "text", text: `Cannot find member with ID: ${userId}` }],
              isError: true
            };
          }

          const role = await guild.roles.fetch(roleId);
          if (!role) {
            return {
              content: [{ type: "text", text: `Cannot find role with ID: ${roleId}` }],
              isError: true
            };
          }

          await member.roles.remove(role, reason || "Role removed via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully removed role "${role.name}" from user ${member.user.tag}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to remove role: ${error}` }],
            isError: true
          };
        }
      }

      // === NEW HANDLERS FOR CATEGORIES AND CHANNELS ===

      case "discord_create_category": {
        const { guildId, name, reason } = CreateCategorySchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const category = await guild.channels.create({
            name,
            type: ChannelType.GuildCategory,
            reason: reason || "Category created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created category "${category.name}" with ID: ${category.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create category: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_list_channels": {
        const { guildId } = ListChannelsSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const channels = await guild.channels.fetch();

          // Group channels by category
          const categories = channels.filter(c => c?.type === ChannelType.GuildCategory);
          const result: any[] = [];

          // Add uncategorized channels first
          const uncategorized = channels.filter(c => c && !c.parentId && c.type !== ChannelType.GuildCategory);
          if (uncategorized.size > 0) {
            result.push({
              category: null,
              categoryName: "Uncategorized",
              channels: uncategorized.map(c => ({
                id: c!.id,
                name: c!.name,
                type: ChannelType[c!.type],
                position: c!.position
              })).sort((a, b) => a.position - b.position)
            });
          }

          // Add categorized channels
          for (const [_, category] of categories) {
            if (!category) continue;
            const categoryChannels = channels.filter(c => c?.parentId === category.id);
            result.push({
              category: category.id,
              categoryName: category.name,
              position: category.position,
              channels: categoryChannels.map(c => ({
                id: c!.id,
                name: c!.name,
                type: ChannelType[c!.type],
                position: c!.position
              })).sort((a, b) => a.position - b.position)
            });
          }

          // Sort by category position
          result.sort((a, b) => (a.position ?? -1) - (b.position ?? -1));

          return {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to list channels: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_voice_channel": {
        const { guildId, name, categoryId, userLimit, bitrate, reason } = CreateVoiceChannelSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const channel = await guild.channels.create({
            name,
            type: ChannelType.GuildVoice,
            parent: categoryId,
            userLimit: userLimit,
            bitrate: bitrate,
            reason: reason || "Voice channel created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created voice channel "${channel.name}" with ID: ${channel.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create voice channel: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_move_channel_to_category": {
        const { channelId, categoryId, reason } = MoveChannelToCategorySchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId}` }],
              isError: true
            };
          }

          if (!('setParent' in channel)) {
            return {
              content: [{ type: "text", text: `Channel type does not support moving to category` }],
              isError: true
            };
          }

          await (channel as any).setParent(categoryId, { reason: reason || "Channel moved via MCP" });

          return {
            content: [{
              type: "text",
              text: `Successfully moved channel to category ${categoryId ?? "(none)"}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to move channel: ${error}` }],
            isError: true
          };
        }
      }

      // === ADDITIONAL HANDLERS FOR COMPLETE SERVER SETUP ===

      case "discord_set_channel_permissions": {
        const { channelId, targetId, targetType, allow, deny, reason } = SetChannelPermissionsSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !('permissionOverwrites' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId} or channel doesn't support permissions` }],
              isError: true
            };
          }

          // Convert permission strings to bitfield
          const allowPerms: bigint[] = [];
          const denyPerms: bigint[] = [];

          if (allow) {
            for (const perm of allow) {
              if (perm in PermissionFlagsBits) {
                allowPerms.push(PermissionFlagsBits[perm as keyof typeof PermissionFlagsBits]);
              }
            }
          }

          if (deny) {
            for (const perm of deny) {
              if (perm in PermissionFlagsBits) {
                denyPerms.push(PermissionFlagsBits[perm as keyof typeof PermissionFlagsBits]);
              }
            }
          }

          await (channel as any).permissionOverwrites.edit(targetId, {
            ...(allowPerms.length > 0 && Object.fromEntries(allow!.map(p => [p, true]))),
            ...(denyPerms.length > 0 && Object.fromEntries(deny!.map(p => [p, false])))
          }, { reason: reason || "Permissions set via MCP", type: targetType === "role" ? 0 : 1 });

          return {
            content: [{
              type: "text",
              text: `Successfully set permissions for ${targetType} ${targetId} on channel ${channelId}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to set permissions: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_edit_channel": {
        const { channelId, name, topic, nsfw, slowmode, position, reason } = EditChannelSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !('edit' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId}` }],
              isError: true
            };
          }

          await (channel as any).edit({
            name,
            topic,
            nsfw,
            rateLimitPerUser: slowmode,
            position,
            reason: reason || "Channel edited via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully edited channel ${channelId}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to edit channel: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_text_channel_in_category": {
        const { guildId, name, categoryId, topic, nsfw, slowmode, reason } = CreateTextChannelInCategorySchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const channel = await guild.channels.create({
            name,
            type: ChannelType.GuildText,
            parent: categoryId,
            topic,
            nsfw,
            rateLimitPerUser: slowmode,
            reason: reason || "Channel created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created text channel "${channel.name}" with ID: ${channel.id} in category ${categoryId}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create text channel: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_announcement_channel": {
        const { guildId, name, topic, categoryId, reason } = CreateAnnouncementChannelSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const channel = await guild.channels.create({
            name,
            type: ChannelType.GuildAnnouncement,
            parent: categoryId,
            topic,
            reason: reason || "Announcement channel created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created announcement channel "${channel.name}" with ID: ${channel.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create announcement channel: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_edit_server": {
        const { guildId, name, description, verificationLevel, defaultNotifications, reason } = EditServerSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          await guild.edit({
            name,
            description,
            verificationLevel,
            defaultMessageNotifications: defaultNotifications,
            reason: reason || "Server edited via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully edited server ${guild.name}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to edit server: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_set_server_icon": {
        const { guildId, imageUrl, reason } = SetServerIconSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          await guild.setIcon(imageUrl, reason || "Server icon set via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully set server icon for ${guild.name}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to set server icon: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_invite": {
        const { channelId, maxAge, maxUses, temporary, unique, reason } = CreateInviteSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !('createInvite' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId} or channel doesn't support invites` }],
              isError: true
            };
          }

          const invite = await (channel as any).createInvite({
            maxAge: maxAge ?? 0,
            maxUses: maxUses ?? 0,
            temporary: temporary ?? false,
            unique: unique ?? false,
            reason: reason || "Invite created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: JSON.stringify({
                code: invite.code,
                url: invite.url,
                maxAge: invite.maxAge,
                maxUses: invite.maxUses,
                temporary: invite.temporary,
                expiresAt: invite.expiresAt
              }, null, 2)
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create invite: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_list_invites": {
        const { guildId } = ListInvitesSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const invites = await guild.invites.fetch();
          const inviteList = invites.map(inv => ({
            code: inv.code,
            url: inv.url,
            channelId: inv.channelId,
            inviter: inv.inviter?.tag,
            uses: inv.uses,
            maxUses: inv.maxUses,
            maxAge: inv.maxAge,
            temporary: inv.temporary,
            createdAt: inv.createdAt,
            expiresAt: inv.expiresAt
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(inviteList, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to list invites: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_delete_invite": {
        const { inviteCode, reason } = DeleteInviteSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const invite = await client.fetchInvite(inviteCode);
          if (!invite) {
            return {
              content: [{ type: "text", text: `Cannot find invite with code: ${inviteCode}` }],
              isError: true
            };
          }

          await invite.delete(reason || "Invite deleted via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully deleted invite ${inviteCode}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to delete invite: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_emoji": {
        const { guildId, name, imageUrl, roles, reason } = CreateEmojiSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const emoji = await guild.emojis.create({
            attachment: imageUrl,
            name,
            roles,
            reason: reason || "Emoji created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created emoji :${emoji.name}: with ID: ${emoji.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create emoji: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_list_emojis": {
        const { guildId } = ListEmojisSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const emojis = await guild.emojis.fetch();
          const emojiList = emojis.map(e => ({
            id: e.id,
            name: e.name,
            animated: e.animated,
            url: e.url,
            available: e.available
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(emojiList, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to list emojis: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_delete_emoji": {
        const { guildId, emojiId, reason } = DeleteEmojiSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const emoji = await guild.emojis.fetch(emojiId);
          if (!emoji) {
            return {
              content: [{ type: "text", text: `Cannot find emoji with ID: ${emojiId}` }],
              isError: true
            };
          }

          const emojiName = emoji.name;
          await emoji.delete(reason || "Emoji deleted via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully deleted emoji :${emojiName}:`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to delete emoji: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_list_members": {
        const { guildId, limit } = ListMembersSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const members = await guild.members.fetch({ limit: limit ?? 100 });
          const memberList = members.map(m => ({
            id: m.id,
            username: m.user.username,
            displayName: m.displayName,
            bot: m.user.bot,
            roles: m.roles.cache.filter(r => r.name !== "@everyone").map(r => ({ id: r.id, name: r.name })),
            joinedAt: m.joinedAt
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(memberList, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to list members: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_kick_member": {
        const { guildId, userId, reason } = KickMemberSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const member = await guild.members.fetch(userId);
          if (!member) {
            return {
              content: [{ type: "text", text: `Cannot find member with ID: ${userId}` }],
              isError: true
            };
          }

          const username = member.user.tag;
          await member.kick(reason || "Kicked via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully kicked ${username} from ${guild.name}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to kick member: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_ban_member": {
        const { guildId, userId, deleteMessageSeconds, reason } = BanMemberSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          await guild.members.ban(userId, {
            deleteMessageSeconds: deleteMessageSeconds ?? 0,
            reason: reason || "Banned via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully banned user ${userId} from ${guild.name}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to ban member: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_unban_member": {
        const { guildId, userId, reason } = UnbanMemberSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          await guild.members.unban(userId, reason || "Unbanned via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully unbanned user ${userId} from ${guild.name}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to unban member: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_timeout_member": {
        const { guildId, userId, duration, reason } = TimeoutMemberSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const member = await guild.members.fetch(userId);
          if (!member) {
            return {
              content: [{ type: "text", text: `Cannot find member with ID: ${userId}` }],
              isError: true
            };
          }

          // Duration in milliseconds
          await member.timeout(duration * 1000, reason || "Timeout via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully timed out ${member.user.tag} for ${duration} seconds`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to timeout member: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_thread": {
        const { channelId, name, autoArchiveDuration, reason } = CreateThreadSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !('threads' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId} or channel doesn't support threads` }],
              isError: true
            };
          }

          const thread = await (channel as any).threads.create({
            name,
            autoArchiveDuration: autoArchiveDuration ?? 1440,
            reason: reason || "Thread created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created thread "${thread.name}" with ID: ${thread.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create thread: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_pin_message": {
        const { channelId, messageId, reason } = PinMessageSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !('messages' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId}` }],
              isError: true
            };
          }

          const message = await (channel as any).messages.fetch(messageId);
          if (!message) {
            return {
              content: [{ type: "text", text: `Cannot find message with ID: ${messageId}` }],
              isError: true
            };
          }

          await message.pin(reason || "Pinned via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully pinned message ${messageId}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to pin message: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_unpin_message": {
        const { channelId, messageId, reason } = UnpinMessageSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !('messages' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId}` }],
              isError: true
            };
          }

          const message = await (channel as any).messages.fetch(messageId);
          if (!message) {
            return {
              content: [{ type: "text", text: `Cannot find message with ID: ${messageId}` }],
              isError: true
            };
          }

          await message.unpin(reason || "Unpinned via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully unpinned message ${messageId}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to unpin message: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_get_pinned_messages": {
        const { channelId } = GetPinnedMessagesSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !('messages' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId}` }],
              isError: true
            };
          }

          const pins = await (channel as any).messages.fetchPinned();
          const pinnedList = pins.map((m: any) => ({
            id: m.id,
            content: m.content,
            author: m.author.tag,
            pinnedAt: m.editedAt || m.createdAt
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(pinnedList, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to get pinned messages: ${error}` }],
            isError: true
          };
        }
      }

      // === EXTENDED FUNCTIONALITY HANDLERS ===

      case "discord_list_bans": {
        const { guildId, limit } = ListBansSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const bans = await guild.bans.fetch({ limit: limit ?? 100 });
          const banList = bans.map(ban => ({
            id: ban.user.id,
            username: ban.user.username,
            tag: ban.user.tag,
            reason: ban.reason
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(banList, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to list bans: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_bulk_delete_messages": {
        const { channelId, messageIds, count } = BulkDeleteMessagesSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || !('bulkDelete' in channel)) {
            return {
              content: [{ type: "text", text: `Cannot find channel with ID: ${channelId}` }],
              isError: true
            };
          }

          let deleted;
          if (messageIds && messageIds.length > 0) {
            deleted = await (channel as any).bulkDelete(messageIds, true);
          } else if (count) {
            deleted = await (channel as any).bulkDelete(Math.min(count, 100), true);
          } else {
            return {
              content: [{ type: "text", text: "Must provide either messageIds or count" }],
              isError: true
            };
          }

          return {
            content: [{
              type: "text",
              text: `Successfully deleted ${deleted.size} messages`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to bulk delete messages: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_scheduled_event": {
        const { guildId, name, description, scheduledStartTime, scheduledEndTime, entityType, channelId, location, image } = CreateScheduledEventSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const entityTypeMap: Record<string, number> = {
            "STAGE_INSTANCE": 1,
            "VOICE": 2,
            "EXTERNAL": 3
          };

          const event = await guild.scheduledEvents.create({
            name,
            description,
            scheduledStartTime: new Date(scheduledStartTime),
            scheduledEndTime: scheduledEndTime ? new Date(scheduledEndTime) : undefined,
            privacyLevel: 2, // Guild only
            entityType: entityTypeMap[entityType],
            channel: channelId,
            entityMetadata: location ? { location } : undefined,
            image
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created event "${event.name}" with ID: ${event.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create scheduled event: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_list_scheduled_events": {
        const { guildId } = ListScheduledEventsSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const events = await guild.scheduledEvents.fetch();
          const eventList = events.map(e => ({
            id: e.id,
            name: e.name,
            description: e.description,
            scheduledStartTime: e.scheduledStartTimestamp,
            scheduledEndTime: e.scheduledEndTimestamp,
            status: e.status,
            entityType: e.entityType,
            channelId: e.channelId,
            location: e.entityMetadata?.location,
            userCount: e.userCount
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(eventList, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to list scheduled events: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_delete_scheduled_event": {
        const { guildId, eventId } = DeleteScheduledEventSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const event = await guild.scheduledEvents.fetch(eventId);
          if (!event) {
            return {
              content: [{ type: "text", text: `Cannot find event with ID: ${eventId}` }],
              isError: true
            };
          }

          await event.delete();

          return {
            content: [{
              type: "text",
              text: `Successfully deleted event ${eventId}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to delete scheduled event: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_sticker": {
        const { guildId, name, description, tags, fileUrl, reason } = CreateStickerSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const sticker = await guild.stickers.create({
            file: fileUrl,
            name,
            description,
            tags,
            reason: reason || "Sticker created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created sticker "${sticker.name}" with ID: ${sticker.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create sticker: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_list_stickers": {
        const { guildId } = ListStickersSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const stickers = await guild.stickers.fetch();
          const stickerList = stickers.map(s => ({
            id: s.id,
            name: s.name,
            description: s.description,
            tags: s.tags,
            url: s.url,
            available: s.available
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(stickerList, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to list stickers: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_delete_sticker": {
        const { guildId, stickerId, reason } = DeleteStickerSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const sticker = await guild.stickers.fetch(stickerId);
          if (!sticker) {
            return {
              content: [{ type: "text", text: `Cannot find sticker with ID: ${stickerId}` }],
              isError: true
            };
          }

          await sticker.delete(reason || "Sticker deleted via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully deleted sticker ${stickerId}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to delete sticker: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_stage_channel": {
        const { guildId, name, categoryId, bitrate, reason } = CreateStageChannelSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const channel = await guild.channels.create({
            name,
            type: ChannelType.GuildStageVoice,
            parent: categoryId,
            bitrate,
            reason: reason || "Stage channel created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created stage channel "${channel.name}" with ID: ${channel.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create stage channel: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_start_stage_instance": {
        const { channelId, topic, privacyLevel } = StartStageInstanceSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || channel.type !== ChannelType.GuildStageVoice) {
            return {
              content: [{ type: "text", text: `Cannot find stage channel with ID: ${channelId}` }],
              isError: true
            };
          }

          const stageChannel = channel as any;
          const instance = await stageChannel.createStageInstance({
            topic,
            privacyLevel: privacyLevel ?? 2
          });

          return {
            content: [{
              type: "text",
              text: `Successfully started stage instance with topic: "${instance.topic}"`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to start stage instance: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_end_stage_instance": {
        const { channelId } = EndStageInstanceSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || channel.type !== ChannelType.GuildStageVoice) {
            return {
              content: [{ type: "text", text: `Cannot find stage channel with ID: ${channelId}` }],
              isError: true
            };
          }

          const stageChannel = channel as any;
          if (!stageChannel.stageInstance) {
            return {
              content: [{ type: "text", text: "No active stage instance in this channel" }],
              isError: true
            };
          }

          await stageChannel.stageInstance.delete();

          return {
            content: [{
              type: "text",
              text: `Successfully ended stage instance`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to end stage instance: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_list_integrations": {
        const { guildId } = ListIntegrationsSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const integrations = await guild.fetchIntegrations();
          const integrationList = integrations.map(i => ({
            id: i.id,
            name: i.name,
            type: i.type,
            enabled: i.enabled,
            account: i.account
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(integrationList, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to list integrations: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_get_audit_log": {
        const { guildId, limit, actionType, userId } = GetAuditLogSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const auditLogs = await guild.fetchAuditLogs({
            limit: limit ?? 50,
            type: actionType as any,
            user: userId
          });

          const entries = auditLogs.entries.map(entry => ({
            id: entry.id,
            action: entry.action,
            actionType: entry.actionType,
            targetId: entry.targetId,
            targetType: entry.targetType,
            executor: entry.executor ? { id: entry.executor.id, tag: entry.executor.tag } : null,
            reason: entry.reason,
            createdAt: entry.createdAt,
            changes: entry.changes
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(entries, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to get audit log: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_move_member_to_voice": {
        const { guildId, userId, channelId } = MoveMemberToVoiceSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const member = await guild.members.fetch(userId);
          if (!member) {
            return {
              content: [{ type: "text", text: `Cannot find member with ID: ${userId}` }],
              isError: true
            };
          }

          await member.voice.setChannel(channelId);

          return {
            content: [{
              type: "text",
              text: channelId
                ? `Successfully moved ${member.user.tag} to voice channel ${channelId}`
                : `Successfully disconnected ${member.user.tag} from voice`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to move member: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_create_automod_rule": {
        const { guildId, name, eventType, triggerType, triggerMetadata, actions, enabled, exemptRoles, exemptChannels, reason } = CreateAutoModRuleSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const rule = await guild.autoModerationRules.create({
            name,
            eventType,
            triggerType,
            triggerMetadata,
            actions,
            enabled: enabled ?? true,
            exemptRoles,
            exemptChannels,
            reason: reason || "AutoMod rule created via MCP"
          });

          return {
            content: [{
              type: "text",
              text: `Successfully created AutoMod rule "${rule.name}" with ID: ${rule.id}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to create AutoMod rule: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_list_automod_rules": {
        const { guildId } = ListAutoModRulesSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const rules = await guild.autoModerationRules.fetch();
          const ruleList = rules.map(r => ({
            id: r.id,
            name: r.name,
            enabled: r.enabled,
            eventType: r.eventType,
            triggerType: r.triggerType,
            triggerMetadata: r.triggerMetadata,
            actions: r.actions,
            exemptRoles: r.exemptRoles,
            exemptChannels: r.exemptChannels
          }));

          return {
            content: [{ type: "text", text: JSON.stringify(ruleList, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to list AutoMod rules: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_delete_automod_rule": {
        const { guildId, ruleId, reason } = DeleteAutoModRuleSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const rule = await guild.autoModerationRules.fetch(ruleId);
          if (!rule) {
            return {
              content: [{ type: "text", text: `Cannot find AutoMod rule with ID: ${ruleId}` }],
              isError: true
            };
          }

          await rule.delete(reason || "AutoMod rule deleted via MCP");

          return {
            content: [{
              type: "text",
              text: `Successfully deleted AutoMod rule ${ruleId}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to delete AutoMod rule: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_set_user_nickname": {
        const { guildId, userId, nickname, reason } = SetUserNicknameSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const guild = await client.guilds.fetch(guildId);
          if (!guild) {
            return {
              content: [{ type: "text", text: `Cannot find guild with ID: ${guildId}` }],
              isError: true
            };
          }

          const member = await guild.members.fetch(userId);
          if (!member) {
            return {
              content: [{ type: "text", text: `Cannot find member with ID: ${userId}` }],
              isError: true
            };
          }

          await member.setNickname(nickname, reason || "Nickname set via MCP");

          return {
            content: [{
              type: "text",
              text: nickname
                ? `Successfully set nickname for ${member.user.tag} to "${nickname}"`
                : `Successfully reset nickname for ${member.user.tag}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to set nickname: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_get_user_info": {
        const { userId } = GetUserInfoSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const user = await client.users.fetch(userId);
          if (!user) {
            return {
              content: [{ type: "text", text: `Cannot find user with ID: ${userId}` }],
              isError: true
            };
          }

          const userInfo = {
            id: user.id,
            username: user.username,
            globalName: user.globalName,
            tag: user.tag,
            bot: user.bot,
            system: user.system,
            avatarURL: user.avatarURL(),
            bannerURL: user.bannerURL(),
            accentColor: user.accentColor,
            createdAt: user.createdAt
          };

          return {
            content: [{ type: "text", text: JSON.stringify(userInfo, null, 2) }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to get user info: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_send_direct_message": {
        const { userId, message } = SendDirectMessageSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const user = await client.users.fetch(userId);
          if (!user) {
            return {
              content: [{ type: "text", text: `Cannot find user with ID: ${userId}` }],
              isError: true
            };
          }

          await user.send(message);

          return {
            content: [{
              type: "text",
              text: `Successfully sent DM to ${user.tag}`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to send DM: ${error}` }],
            isError: true
          };
        }
      }

      case "discord_crosspost_message": {
        const { channelId, messageId } = CrosspostMessageSchema.parse(args);
        try {
          if (!client.isReady()) {
            return {
              content: [{ type: "text", text: "Discord client not logged in. Please use discord_login tool first." }],
              isError: true
            };
          }

          const channel = await client.channels.fetch(channelId);
          if (!channel || channel.type !== ChannelType.GuildAnnouncement) {
            return {
              content: [{ type: "text", text: `Channel ${channelId} is not an announcement channel` }],
              isError: true
            };
          }

          const message = await (channel as any).messages.fetch(messageId);
          if (!message) {
            return {
              content: [{ type: "text", text: `Cannot find message with ID: ${messageId}` }],
              isError: true
            };
          }

          await message.crosspost();

          return {
            content: [{
              type: "text",
              text: `Successfully crossposted message ${messageId} to all following servers`
            }]
          };
        } catch (error) {
          return {
            content: [{ type: "text", text: `Failed to crosspost message: ${error}` }],
            isError: true
          };
        }
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        content: [{ 
          type: "text", 
          text: `Invalid arguments: ${error.errors
            .map((e) => `${e.path.join(".")}: ${e.message}`)
            .join(", ")}` 
        }],
        isError: true
      };
    }
    
    return {
      content: [{ type: "text", text: `Error executing tool: ${error}` }],
      isError: true
    };
  }
});

// Auto-login on startup if token is available
const autoLogin = async () => {
    const token = config.DISCORD_TOKEN;
    if (token) {
        try {
            await client.login(token);
        } catch (error) {
            console.error("Auto-login failed:", error);
        }
    } else {
        console.log("No Discord token found in config, skipping auto-login");
    }
};

// Start auto-login process
autoLogin();
  
const transport = new StdioServerTransport();
await server.connect(transport);