import { Module } from '@nestjs/common'

/**
 * Shared Module
 *
 * Contains shared domain concepts and utilities used across bounded contexts.
 * Value objects, common interfaces, and shared services.
 */
@Module({
  imports: [],
  providers: [],
  exports: []
})
export class SharedModule {}
